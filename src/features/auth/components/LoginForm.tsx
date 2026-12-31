"use client";

import { useActionState, useState } from "react";
import { Button, Field, IconButton, Input } from "@/components/ui/controls";
import { login } from "../actions";
import styles from "./login.module.css";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(login, null);
  const [visible, setVisible] = useState(false);

  return (
    <form action={formAction} className={styles.form}>
      <Field label="Email" htmlFor="email">
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          defaultValue={state?.email}
          required
        />
      </Field>
      <Field label="Password" htmlFor="password" error={state?.error}>
        <div className={styles.password}>
          <Input
            id="password"
            name="password"
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            required
          />
          <IconButton
            icon="eye"
            label={visible ? "Sembunyikan password" : "Tampilkan password"}
            aria-pressed={visible}
            className={styles.reveal}
            onClick={() => setVisible((value) => !value)}
          />
        </div>
      </Field>
      <Button type="submit" variant="primary" size="lg" disabled={pending}>
        {pending ? "Memeriksa…" : "Masuk"}
      </Button>
    </form>
  );
}
