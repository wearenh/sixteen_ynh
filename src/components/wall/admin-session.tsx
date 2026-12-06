import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

const SECRET_KEY = "sixteen-admin-secret";

export function useAdminSession() {
  const [admin, setAdmin] = useState(false);
  const [secret, setSecret] = useState("");
  const [ready, setReady] = useState(false);

  const check = useCallback(async (nextSecret: string) => {
    const headers: Record<string, string> = {};
    if (nextSecret) headers.authorization = `Bearer ${nextSecret}`;
    try {
      const response = await fetch("/api/admin/session", {
        headers,
        credentials: "include",
        redirect: "manual",
      });
      if (!response.ok) {
        setAdmin(false);
        return false;
      }
      const body = (await response.json()) as { admin?: boolean };
      const ok = Boolean(body.admin);
      setAdmin(ok);
      return ok;
    } catch {
      setAdmin(false);
      return false;
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    let stored = "";
    try {
      stored = sessionStorage.getItem(SECRET_KEY) ?? "";
    } catch {
      stored = "";
    }
    setSecret(stored);
    void check(stored);
  }, [check]);

  async function unlock(next: string) {
    const trimmed = next.trim();
    const ok = await check(trimmed);
    if (!ok) return false;
    setSecret(trimmed);
    try {
      if (trimmed) sessionStorage.setItem(SECRET_KEY, trimmed);
      else sessionStorage.removeItem(SECRET_KEY);
    } catch {
      /* ignore */
    }
    return true;
  }

  function lock() {
    setSecret("");
    try {
      sessionStorage.removeItem(SECRET_KEY);
    } catch {
      /* ignore */
    }
    void check("");
  }

  return { admin, secret, ready, unlock, lock };
}

export async function adminPost(path: string, secret: string, body: unknown) {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (secret) headers.authorization = `Bearer ${secret}`;
  const response = await fetch(path, {
    method: "POST",
    headers,
    credentials: "include",
    redirect: "manual",
    body: JSON.stringify(body),
  });
  let payload: { error?: string } = {};
  try {
    payload = (await response.json()) as { error?: string };
  } catch {
    payload = {};
  }
  if (!response.ok) {
    throw new Error(payload.error || "Could not save.");
  }
  return payload;
}

export function UnlockDialog({
  open,
  onOpenChange,
  onUnlock,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUnlock: (secret: string) => Promise<boolean>;
}) {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    const ok = await onUnlock(value);
    setPending(false);
    if (!ok) {
      setError("That secret is not the admin secret.");
      return;
    }
    setValue("");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Admin</DialogTitle>
          <DialogDescription>
            Visitors can watch. Editing needs the admin secret from the YunoHost config panel, or a
            signed-in YunoHost administrator.
          </DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-3" onSubmit={(event) => void submit(event)}>
          <Input
            type="password"
            autoComplete="current-password"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="Admin secret"
            aria-label="Admin secret"
          />
          {error ? <p className="text-sm text-danger">{error}</p> : null}
          <Button type="submit" disabled={pending}>
            {pending ? "Checking" : "Unlock"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
