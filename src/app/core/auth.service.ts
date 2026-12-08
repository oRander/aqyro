import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { GoogleAuthProvider, onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup, signOut } from 'firebase/auth';
import { Api } from './api.service';
import { auth } from './firebase';
import { DEMO_PASSWORD } from './firebase.config';
import { Me } from './models';

@Injectable({ providedIn: 'root' })
export class Auth {
  private api = inject(Api);
  private router = inject(Router);

  readonly me = signal<Me | null>(null);
  readonly loaded = signal(false);
  readonly loggedIn = computed(() => this.me() !== null);

  /** Resolve quando o Firebase disser se há alguém logado (só na primeira vez). */
  private ready: Promise<void>;

  constructor() {
    this.ready = new Promise((resolve) => {
      onAuthStateChanged(auth, async () => {
        await this.reload();
        resolve();
      });
    });
  }

  async ensureLoaded(): Promise<Me | null> {
    await this.ready;
    return this.me();
  }

  async reload(): Promise<Me | null> {
    let me: Me | null = null;
    try {
      me = await this.api.loadMe();
    } catch {
      me = null;
    }
    this.set(me);
    return me;
  }

  set(me: Me | null) {
    this.me.set(me);
    this.api.setCurrent(me);
    this.loaded.set(true);
  }

  async loginWithGoogle(): Promise<Me | null> {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await signInWithPopup(auth, provider);
    return this.reload();
  }

  /** Só no emulador: entra como um dos perfis de exemplo criados pelo seed. */
  async loginDemo(email: string): Promise<Me | null> {
    await signInWithEmailAndPassword(auth, email, DEMO_PASSWORD);
    return this.reload();
  }

  async logout() {
    await signOut(auth);
    this.set(null);
    this.router.navigateByUrl('/entrar');
  }
}
