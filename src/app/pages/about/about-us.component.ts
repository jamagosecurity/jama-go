import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { RevealDirective } from '../../directives/reveal.directive';
import { CountUpDirective } from '../../directives/count-up.directive';
import { LanguageService } from '../../services/language.service';
import { siteImage } from '../../utils/site-image';
import { WHATSAPP_PATH } from '../../utils/whatsapp-icon';
import { CEO, DEPARTMENTS, LEADERSHIP_ROWS, PEOPLE_ORDER, TEAM_SIZE, TeamDepartment, TeamMember, Text2 } from './team.data';

/** About Us: the company story, what it stands for, and the whole team. */
@Component({
  selector: 'app-about-us',
  standalone: true,
  imports: [NgTemplateOutlet, RouterLink, RevealDirective, CountUpDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './about-us.component.html',
  styleUrl: './about-us.component.css',
})
export class AboutUsComponent {
  protected readonly language = inject(LanguageService);
  protected readonly img = siteImage;
  protected readonly whatsappPath = WHATSAPP_PATH;
  protected readonly whatsappHref = 'https://wa.me/97430644006?text=Hello%20Jama%20Go%2C%20I%20would%20like%20a%20free%20site%20survey.';

  protected readonly ceo = CEO;
  protected readonly departments = DEPARTMENTS;
  /** Everyone after the General Manager, department by department, the head first. */
  private readonly everyone: (TeamMember & { dept: TeamDepartment })[] = DEPARTMENTS.flatMap((dept) =>
    [...(dept.head ? [dept.head] : []), ...dept.members].map((m) => ({ ...m, dept })));
  /** The rows of large cards under the General Manager. */
  protected readonly leaderRows = LEADERSHIP_ROWS.map((row) => ({
    key: row.key,
    label: row.label,
    people: row.names.map((name) => this.everyone.find((p) => p.name === name)).filter((p) => p !== undefined),
  }));
  /** Everyone else: one equal card each. */
  protected readonly people = this.everyone
    .filter((p) => !LEADERSHIP_ROWS.some((row) => row.names.includes(p.name)))
    .map((p, i) => ({ p, rank: PEOPLE_ORDER.includes(p.name) ? PEOPLE_ORDER.indexOf(p.name) : PEOPLE_ORDER.length + i }))
    .sort((a, b) => a.rank - b.rank)
    .map(({ p }) => p);
  protected readonly teamSize = TEAM_SIZE;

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

  /** A two-language text in the current language. */
  protected say(text: Text2): string {
    return this.language.text(text.en, text.ar);
  }

  protected initials(m: TeamMember): string {
    return m.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('');
  }

  protected paths(d: string): string[] { return d.split('|'); }
}
