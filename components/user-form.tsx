import Form from "next/form";

/** GitHub ユーザー名を入れて、?user=名前 のページへ移る */
export function UserForm({ defaultValue }: { defaultValue?: string }) {
  return (
    <Form action="/" className="flex w-full max-w-sm flex-col gap-3 sm:flex-row">
      <label htmlFor="user" className="sr-only">
        GitHub ユーザー名
      </label>
      <input
        id="user"
        name="user"
        defaultValue={defaultValue}
        placeholder="GitHub ユーザー名"
        required
        maxLength={39}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        autoFocus
        className="min-w-0 flex-1 rounded-md border-2 border-snow-dark bg-night px-3 py-2 text-base text-snow placeholder:text-snow-dark focus:border-gold focus:outline-none"
      />
      <button
        type="submit"
        className="rounded-md border-2 border-gold bg-night-accent px-4 py-2 text-base text-gold hover:bg-gold hover:text-night"
      >
        ツリーにする
      </button>
    </Form>
  );
}
