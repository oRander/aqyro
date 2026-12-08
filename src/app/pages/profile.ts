import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { Api, errorMessage } from '../core/api.service';
import { badges, RATING_CRITERIA, styleLabel } from '../core/labels';
import { Profile, Rating } from '../core/models';
import { Social } from '../core/social.service';
import { TimeAgoPipe } from '../core/time-ago.pipe';
import { Toast } from '../core/toast.service';
import { Avatar } from '../shared/avatar';
import { FeedList, FeedLoader } from '../shared/feed-list';
import { GameChip } from '../shared/game-chip';
import { RatingSummaryView } from '../shared/rating-summary';
import { StarsInput } from '../shared/stars-input';
import { UserTags } from '../shared/user-tags';

@Component({
  selector: 'app-profile',
  imports: [RouterLink, FormsModule, DatePipe, Avatar, UserTags, GameChip, FeedList, RatingSummaryView, StarsInput, TimeAgoPipe],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
})
export class ProfilePage {
  private api = inject(Api);
  private toast = inject(Toast);
  private social = inject(Social);
  private router = inject(Router);
  opening = signal(false);
  private title = inject(Title);

  handle = input.required<string>();
  profile = signal<Profile | null>(null);
  error = signal<string | null>(null);
  tab = signal<'posts' | 'ratings'>('posts');
  ratings = signal<Rating[]>([]);

  criteria = RATING_CRITERIA;
  rateOpen = signal(false);
  form = signal({ chill: 0, teaching: 0, skill: 0, communication: 0 });
  comment = signal('');
  saving = signal(false);

  badges = computed(() => badges(this.profile()?.ratings));
  style = computed(() => (this.profile() ? styleLabel(this.profile()!.playStyle) : ''));
  canRate = computed(() => {
    const p = this.profile();
    return !!p && !p.me && p.user.accountType !== 'COMMERCIAL';
  });
  formComplete = computed(() => Object.values(this.form()).every((v) => v > 0));
  website = computed(() => {
    const w = this.profile()?.website;
    return w && /^https?:\/\//i.test(w) ? w : null;
  });
  youtubeUrl = computed(() => {
    const y = this.profile()?.youtube;
    return y ? `https://youtube.com/${y.startsWith('@') ? y : '@' + y}` : null;
  });
  loader = computed<FeedLoader>(() => {
    const h = this.handle();
    return (before) => this.api.userPosts(h, before);
  });

  constructor() {
    effect(() => {
      const h = this.handle();
      this.profile.set(null);
      this.error.set(null);
      this.tab.set('posts');
      this.rateOpen.set(false);
      this.load(h);
    });
    effect(() => {
      if (this.tab() === 'ratings') this.loadRatings();
    });
  }

  private load(handle: string) {
    this.api.profile(handle).subscribe({
      next: (p) => {
        this.profile.set(p);
        this.title.setTitle(`${p.user.name} (@${p.user.handle}) · AQYRO`);
        const r = p.myRating;
        this.form.set(r ? { chill: r.chill, teaching: r.teaching, skill: r.skill, communication: r.communication }
                        : { chill: 0, teaching: 0, skill: 0, communication: 0 });
        this.comment.set(r?.comment ?? '');
      },
      error: (e) => this.error.set(errorMessage(e)),
    });
  }

  private loadRatings() {
    this.api.ratings(this.handle()).subscribe((r) => this.ratings.set(r));
  }

  setScore(key: 'chill' | 'teaching' | 'skill' | 'communication', v: number) {
    this.form.update((f) => ({ ...f, [key]: v }));
  }

  /** Abre (ou cria) a conversa individual com essa pessoa. */
  async message() {
    const p = this.profile();
    if (!p) return;
    this.opening.set(true);
    try {
      this.router.navigate(['/mensagens', await this.social.openDm(p.user.uid)]);
    } catch (e) {
      this.toast.show(errorMessage(e));
    } finally {
      this.opening.set(false);
    }
  }

  toggleFollow() {
    const p = this.profile()!;
    const following = !p.followedByMe;
    this.profile.set({ ...p, followedByMe: following, followers: p.followers + (following ? 1 : -1) });
    (following ? this.api.follow(p.user.handle) : this.api.unfollow(p.user.handle)).subscribe({
      error: (e) => {
        this.profile.set(p);
        this.toast.show(errorMessage(e));
      },
    });
  }

  submitRating() {
    if (!this.formComplete()) return;
    this.saving.set(true);
    this.api.rate(this.handle(), { ...this.form(), comment: this.comment().trim() || null }).subscribe({
      next: () => {
        this.saving.set(false);
        this.rateOpen.set(false);
        this.toast.show('Avaliação salva');
        this.load(this.handle());
        this.tab.set('ratings');
        this.loadRatings();
      },
      error: (e) => {
        this.saving.set(false);
        this.toast.show(errorMessage(e));
      },
    });
  }

  removeRating() {
    this.api.unrate(this.handle()).subscribe(() => {
      this.toast.show('Avaliação removida');
      this.rateOpen.set(false);
      this.load(this.handle());
      this.loadRatings();
    });
  }
}
