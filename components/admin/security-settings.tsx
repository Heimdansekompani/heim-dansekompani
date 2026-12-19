"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
  verifyBeforeUpdateEmail,
  type User,
} from "firebase/auth";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// Firebase requires a recent sign-in before it will accept a password or
// email change; re-entering the current password each time satisfies that
// without forcing a full re-login.
function reauthenticate(user: User, currentPassword: string) {
  if (!user.email) throw new Error("Kontoen mangler en e-postadresse.");
  return reauthenticateWithCredential(
    user,
    EmailAuthProvider.credential(user.email, currentPassword),
  );
}

type OpenForm = "email" | "password" | null;

interface FormProps {
  user: User;
  // Called after a successful change with a message to keep showing once
  // the form has closed.
  onDone: (message: string) => void;
  onCancel: () => void;
}

/**
 * Account settings collapsed to two buttons; clicking one opens its form
 * below (one at a time). Closing unmounts the form, so typed passwords
 * never linger in hidden fields.
 */
export function SecuritySettings({ user }: { user: User }) {
  const [open, setOpen] = useState<OpenForm>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function toggle(form: Exclude<OpenForm, null>) {
    setNotice(null);
    setOpen((current) => (current === form ? null : form));
  }

  function handleDone(message: string) {
    setOpen(null);
    setNotice(message);
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="font-serif text-lg tracking-wide">Konto</h2>
        <p className="mt-1 font-serif text-sm text-white/50">
          E-post: {user.email}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant={open === "email" ? "secondary" : "outline"}
          aria-expanded={open === "email"}
          onClick={() => toggle("email")}
        >
          Endre e-post
        </Button>
        <Button
          type="button"
          variant={open === "password" ? "secondary" : "outline"}
          aria-expanded={open === "password"}
          onClick={() => toggle("password")}
        >
          Endre passord
        </Button>
      </div>
      {notice && <p className="text-sm text-emerald-400">{notice}</p>}
      {open === "email" && (
        <ChangeEmailForm
          user={user}
          onDone={handleDone}
          onCancel={() => setOpen(null)}
        />
      )}
      {open === "password" && (
        <ChangePasswordForm
          user={user}
          onDone={handleDone}
          onCancel={() => setOpen(null)}
        />
      )}
    </div>
  );
}

function ChangeEmailForm({ user, onDone, onCancel }: FormProps) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await reauthenticate(user, currentPassword);
      // The account's email only actually changes once the confirmation
      // link is clicked — see the reconciliation effect in AdminHomePage
      // that syncs the Firestore users/{uid} doc once that happens.
      await verifyBeforeUpdateEmail(user, newEmail);
      onDone(
        `Vi har sendt en bekreftelseslenke til ${newEmail}. E-posten endres først når du klikker på lenken der.`,
      );
    } catch {
      setError("Kunne ikke endre e-post. Sjekk passordet og prøv igjen.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex max-w-xl flex-col gap-4 rounded-lg border border-white/15 p-4"
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email-current-password">Nåværende passord</Label>
        <Input
          id="email-current-password"
          type="password"
          autoComplete="current-password"
          required
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="new-email">Ny e-post</Label>
        <Input
          id="new-email"
          type="email"
          autoComplete="email"
          required
          value={newEmail}
          onChange={(event) => setNewEmail(event.target.value)}
        />
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <FormActions submitting={submitting} onCancel={onCancel}>
        {submitting ? "Sender …" : "Send bekreftelse"}
      </FormActions>
    </form>
  );
}

function ChangePasswordForm({ user, onDone, onCancel }: FormProps) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (newPassword !== confirmPassword) {
      setError("De nye passordene er ikke like.");
      return;
    }

    setSubmitting(true);
    try {
      await reauthenticate(user, currentPassword);
      await updatePassword(user, newPassword);
      onDone("Passordet er endret.");
    } catch {
      setError(
        "Kunne ikke endre passord. Sjekk nåværende passord og prøv igjen.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex max-w-xl flex-col gap-4 rounded-lg border border-white/15 p-4"
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="password-current-password">Nåværende passord</Label>
        <Input
          id="password-current-password"
          type="password"
          autoComplete="current-password"
          required
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="new-password">Nytt passord</Label>
        <Input
          id="new-password"
          type="password"
          autoComplete="new-password"
          required
          minLength={6}
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="confirm-password">Bekreft nytt passord</Label>
        <Input
          id="confirm-password"
          type="password"
          autoComplete="new-password"
          required
          minLength={6}
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
        />
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <FormActions submitting={submitting} onCancel={onCancel}>
        {submitting ? "Lagrer …" : "Lagre nytt passord"}
      </FormActions>
    </form>
  );
}

function FormActions({
  submitting,
  onCancel,
  children,
}: {
  submitting: boolean;
  onCancel: () => void;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button type="submit" disabled={submitting}>
        {children}
      </Button>
      <Button
        type="button"
        variant="ghost"
        disabled={submitting}
        onClick={onCancel}
      >
        Avbryt
      </Button>
    </div>
  );
}
