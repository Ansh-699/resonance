import { SignIn } from "@clerk/nextjs";

import Link from "next/link";
import { previewOnly } from "@/lib/preview";

export default function SignInPage() {
  return (
    <div className="flex min-h-dvh flex-col gap-6 items-center justify-center bg-[#f2f6f4] px-4 py-10">
      {previewOnly && <Link href="/demo" className="font-medium text-[#006e66] underline underline-offset-4">Try the studio as a guest</Link>}
      <SignIn
        appearance={{
          elements: {
            rootBox: "mx-auto",
            card: "shadow-lg",
          },
        }}
      />
    </div>
  );
}
