import {NextResponse} from 'next/server';
import {database} from '@/lib/roles';
import {exportUnrealPractice} from '@/lib/unreal-practice';
export const dynamic='force-dynamic';
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET,OPTIONS',
 'Access-Control-Allow-Headers':'Content-Type','X-Content-Type-Options':'nosniff'};
export async function OPTIONS(){return new NextResponse(null,{status:204,headers:cors});}
export async function GET(request:Request,{params}:{params:Promise<{code:string}>}){
 const {code}=await params;
 if(!/^[A-Za-z0-9_-]{8,45}$/.test(code))
  return NextResponse.json({error:'Invalid course code'},{status:400,headers:cors});
 if(!process.env.DATABASE_URL)
  return NextResponse.json({error:'Course service unavailable'},{status:503,headers:cors});
 try{
  const sql=database();
  const records=await sql`SELECT payload FROM teacher_course_packs WHERE share_code=${code} AND published=true LIMIT 1`;
  if(!records.length)return NextResponse.json({error:'No published course found'},{status:404,headers:cors});
  if(new URL(request.url).searchParams.get('format')==='unreal'){
   const practice=exportUnrealPractice(records[0].payload);
   if(!practice)return NextResponse.json({error:'This course cannot be exported as Unreal practice'},{status:422,headers:cors});
   return NextResponse.json(practice,{headers:{...cors,'Cache-Control':'no-store',
    'Content-Disposition':'attachment; filename="InstructorPractice.json"'}});
  }
  return NextResponse.json(records[0].payload,{status:200,headers:{...cors,'Cache-Control':'public,max-age=60,s-maxage=60'}});
 }catch{return NextResponse.json({error:'Course service unavailable'},{status:503,headers:cors});}
}
