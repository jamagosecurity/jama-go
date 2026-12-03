import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { RevealDirective } from '../../directives/reveal.directive';
import { CountUpDirective } from '../../directives/count-up.directive';
import { LanguageService } from '../../services/language.service';
import { siteImage } from '../../utils/site-image';
import { WHATSAPP_PATH } from '../../utils/whatsapp-icon';
import { TEAM, TEAM_GROUPS, TeamGroup, TeamMember } from './team.data';

/** About Us: the company story, what it stands for, and the whole team. */
@Component({
  selector: 'app-about-us',
  standalone: true,
  imports: [RouterLink, RevealDirective, CountUpDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './about-us.component.html',
  styleUrl: './about-us.component.css',
})
export class AboutUsComponent {
  protected readonly language = inject(LanguageService);
  protected readonly img = siteImage;
  protected readonly whatsappPath = WHATSAPP_PATH;
  protected readonly whatsappHref = 'https://wa.me/97430644006?text=Hello%20Jama%20Go%2C%20I%20would%20like%20a%20free%20site%20survey.';

  protected readonly groups = TEAM_GROUPS;
  protected readonly leaders = TEAM.filter((m) => m.featured);
  private readonly members = TEAM.filter((m) => !m.featured);
  protected readonly teamSize = TEAM.length;

  protected readonly filter = signal<TeamGroup | 'all'>('all');
  protected readonly query = signal('');

  protected readonly counts = computed(() => {
    const c = new Map<string, number>();
    for (const m of TEAM) c.set(m.team, (c.get(m.team) ?? 0) + 1);
    return c;
  });

  protected readonly shown = computed(() => {
    const f = this.filter();
    const q = this.query().trim().toLowerCase();
    return this.members.filter((m) =>
      (f === 'all' || m.team === f) &&
      (!q || `${m.name} ${m.role} ${this.groupLabel(m.team)}`.toLowerCase().includes(q)));
  });

  protected readonly values = [
    { en: 'Honest advice', ar: 'نصيحة صادقة', textEn: 'We recommend what the site needs, not the most expensive option on the shelf.', textAr: 'نوصي بما يحتاجه الموقع فعلاً، لا بالخيار الأغلى.', icon: 'M12 3l7 4v5c0 4.5-3 8-7 9-4-1-7-4.5-7-9V7z|M9 12l2 2 4-4' },
    { en: 'Done properly', ar: 'تنفيذ متقن', textEn: 'Neat cabling, tested equipment and a clear handover — every job, every time.', textAr: 'تمديدات مرتبة ومعدات مُختبرة وتسليم واضح في كل مشروع.', icon: 'M4 12l5 5L20 6' },
    { en: 'Approval-ready', ar: 'جاهز للاعتماد', textEn: 'MOI-SSD drawings, storage calculations and inspections handled by people who do it daily.', textAr: 'مخططات وحسابات تخزين وفحوصات MOI-SSD يتولاها فريق يعمل بها يومياً.', icon: 'M7 3h7l5 5v13H7z|M14 3v5h5|M10 13h6|M10 17h6' },
    { en: 'Here after handover', ar: 'معك بعد التسليم', textEn: 'Our team stays reachable for service, maintenance and AMC across Qatar.', textAr: 'فريقنا متاح للخدمة والصيانة وعقود الصيانة السنوية في جميع أنحاء قطر.', icon: 'M4 14v-2a8 8 0 0116 0v2|M4 14h3v5H4z|M17 14h3v5h-3z' },
  ];

  constructor() {
    const title = inject(Title);
    const meta = inject(Meta);
    effect(() => {
      title.setTitle(this.language.text('About Us — Our Team | Jama Go Security, Doha', 'من نحن — فريقنا | جاما جو للأنظمة الأمنية، الدوحة'));
      meta.updateTag({
        name: 'description',
        content: this.language.text(
          'Meet Jama Go Security Equipment — a Doha team of certified engineers, MOI-SSD specialists and installers delivering CCTV, access control and security systems across Qatar.',
          'تعرّف على جاما جو — فريق في الدوحة من المهندسين المعتمدين ومتخصصي MOI-SSD والفنيين لتركيب الكاميرات وأنظمة التحكم بالدخول في قطر.'),
      });
    });
  }

  protected groupLabel(key: TeamGroup): string {
    const g = TEAM_GROUPS.find((x) => x.key === key)!;
    return this.language.text(g.en, g.ar);
  }

  protected initials(m: TeamMember): string {
    return m.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('');
  }

  protected paths(d: string): string[] { return d.split('|'); }

  protected onSearch(e: Event): void { this.query.set((e.target as HTMLInputElement).value); }
}
