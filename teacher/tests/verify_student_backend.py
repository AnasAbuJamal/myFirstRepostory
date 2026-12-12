"""Check the local Teacher Studio copy against the authenticated classroom baseline."""
import hashlib
import sys
from pathlib import Path

EXPECTED = {
    "app/api/student/reading/submit/route.ts": "21bd1f8d4ec36d4636cd4ecc7041b9d4957e9c79",
    "app/api/student/vocabulary/route.ts": "5ced2a9bd3ae34f872676636df4d2c3d23eed074",
    "app/dashboard/library/page.tsx": "28a2c9e7422b6b98571cf69d4ed5514c60eae552",
    "app/api/student/courses/complete/route.ts": "e85a2831dc8c719a55fdda17990914027a3b1aa6",
    "app/api/student/courses/route.ts": "a00b5759a44e308cc4d0f751e47c9b9861bb3dc4",
    "app/api/student/session/route.ts": "c7ea4ba6dc03f5534a994e44e48386168103cc0f",
    "app/dashboard/students/activation-form.tsx": "92f5e09369b7c4557b1292ff85cb8b491270e33c",
    "lib/student/auth.ts": "507d253e5406d4667986f5786c686ab0a7c95491",
    "lib/unreal-practice.ts": "70e6e3aacfb8aa8e4f958e5d564d7c60554e0c75"
}

def check(root):
    issues = 0
    for relative, expected in EXPECTED.items():
        path = root / relative
        if not path.is_file():
            print('MISSING', relative)
            issues += 1
        elif hashlib.sha1(path.read_bytes()).hexdigest() != expected:
            print('REVIEW', relative)
            issues += 1
        else:
            print('MATCH', relative)
    return int(issues > 0)

if __name__ == '__main__':
    sys.exit(check(Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[1]))
