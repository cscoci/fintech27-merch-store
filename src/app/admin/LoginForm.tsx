"use client";

import { useActionState } from "react";
import { login, type LoginState } from "./actions";

export default function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  return (
    <form action={action} className="mx-auto max-w-sm rounded-xl border border-stone-200 bg-white p-6">
      <h1 className="text-xl font-semibold">Admin login</h1>
      <label className="mt-4 block text-sm font-medium">Password
        <input name="password" type="password" required autoComplete="current-password"
          className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 font-normal" />
      </label>
      {state.error && <p className="mt-3 text-sm text-red-600">{state.error}</p>}
      <button disabled={pending} className="mt-4 w-full rounded-lg bg-stone-900 py-2.5 font-medium text-white disabled:opacity-50">
        {pending ? "Checking…" : "Log in"}
      </button>
    </form>
  );
}
