import { z } from 'zod';

const activity = z.discriminatedUnion('type', [
  z.object({ type: z.literal('card'), prompt: z.string(), answer: z.string() }),
  z.object({
    type: z.literal('choice'), prompt: z.string(), answer: z.string(),
    options: z.array(z.string()).min(2), explanation: z.string().optional()
  })
]);

const chapter = z.object({
  id: z.string(), title: z.string(),
  lesson: z.object({
    title: z.string(), content: z.string(), room: z.string().nullish(),
    activities: z.array(activity).nullish().transform(items => items ?? [])
  })
});

export const catalog = z.object({
  studentId: z.string(), balance: z.number(), xp: z.number(),
  courses: z.array(z.object({
    packId: z.string(), title: z.string(), completed: z.array(z.string()),
    curriculum: z.object({
      subject: z.string(), modules: z.array(chapter),
      assignments: z.array(z.object({
        id:z.string(), title:z.string(), prompt:z.string(), points:z.number(),
        dueDate:z.string().optional(), moduleId:z.string().optional()
      })).default([]),
      announcements: z.array(z.object({
        id:z.string(), title:z.string(), body:z.string(), date:z.string().optional()
      })).default([])
    })
  })),
  pathways: z.array(z.object({
    id: z.string(), title: z.string(), description: z.string().nullish(),
    courses: z.array(z.object({ courseId: z.string(), sequence: z.number(), required: z.boolean() }))
  })).default([])
});

export type Catalog = z.infer<typeof catalog>;
export type Chapter = z.infer<typeof chapter>;
export type Selection = { packId: string; moduleId: string };
export const receipt = z.object({
  completed: z.literal(true), awarded: z.number().nonnegative(), balance: z.number(), xp: z.number()
});

export class SessionEnded extends Error {}

export async function studentRequest(path: 'assignments' | 'library' | 'reading/submit' | 'vocabulary' | 'courses' | 'courses/complete' | 'session',
  method: 'GET' | 'POST' | 'DELETE', token?: string, data?: object) {
  const response = await fetch('/api/student/' + path, {
    method, cache: 'no-store', redirect: 'error',
    headers: {
      ...(data ? {'Content-Type': 'application/json'} : {}),
      ...(token ? {Authorization: 'Bearer ' + token} : {})
    },
    body: data ? JSON.stringify(data) : undefined
  });
  if (response.status === 401) {
    if (token) throw new SessionEnded();
    throw new Error('This code has expired or was already used. Ask your teacher for a new code.');
  }
  if (path==='assignments' && response.status===403) throw new Error('This assignment is no longer available. Refresh your courses.');
  if (path==='assignments' && response.status===409) throw new Error('The assignment or your answer changed. Copy your text before refreshing.');
  if (response.status === 409) throw new Error('Your work changed in another session. Copy your notes and refresh.');
  if (response.status === 403 && (path==='library' || path==='reading/submit'))
    throw new Error('This reading is no longer available. Refresh your library.');
  if (response.status === 403) throw new SessionEnded();
  if (response.status === 429) throw new Error('Too many attempts. Please wait a few minutes.');
  if (!response.ok) throw new Error('The classroom service could not finish that request. Please try again.');
  if (method === 'DELETE') return null;
  return response.json();
}
