import { Injectable } from '@angular/core';

// PasswordCredential is Chromium-only and missing from lib.dom
type PasswordCredentialCtor = new (data: {
  id: string;
  password: string;
}) => Credential;
type StoredPasswordCredential = Credential & { password: string };

@Injectable({
  providedIn: 'root',
})
export class BrowserCredentialService {
  private readonly passwordCredential = (
    globalThis as { PasswordCredential?: PasswordCredentialCtor }
  ).PasswordCredential;

  private get isSupported(): boolean {
    return !!this.passwordCredential && !!navigator.credentials;
  }

  public save(username: string, password: string): void {
    if (!this.isSupported || !username || !password) return;

    const credential = new this.passwordCredential!({ id: username, password });
    navigator.credentials.store(credential).catch(() => {});
  }

  public async load(): Promise<
    { username: string; password: string } | undefined
  > {
    if (!this.isSupported) return undefined;

    const credential = await navigator.credentials
      .get({
        password: true,
        mediation: 'silent',
      } as CredentialRequestOptions)
      .catch(() => null);
    if (credential?.type !== 'password') return undefined;

    const { id, password } = credential as StoredPasswordCredential;
    return { username: id, password };
  }
}
