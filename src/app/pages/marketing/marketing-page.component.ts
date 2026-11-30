import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { RevealDirective } from '../../directives/reveal.directive';
import { CountUpDirective } from '../../directives/count-up.directive';
import { LanguageService } from '../../services/language.service';
import { siteImage } from '../../utils/site-image';
import { WHATSAPP_PATH } from '../../utils/whatsapp-icon';
import { MARKETING_PAGES, PAGE_ART_DIRECTION } from './marketing-page.content';
import { MARKETING_PAGES_AR } from './marketing-page.ar';
import { DEFAULT_LAYOUT, MARKETING_IMAGES, THEME_TONE } from './marketing-page.images';

/** Line icons (24×24 stroke paths) for the feature rows, the facts and the steps. */
const ICONS = {
  shield: ['M12 2.5 20 5.5v6c0 5-3.4 8.4-8 9.9-4.6-1.5-8-4.9-8-9.9v-6Z', 'm8.5 12 2.5 2.5 4.5-5'],
  eye: ['M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z', 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z'],
  headset: ['M4 13a8 8 0 0 1 16 0', 'M4 13v4a2 2 0 0 0 2 2h1v-6H4', 'M20 13v4a2 2 0 0 1-2 2h-1v-6h3'],
  clipboard: ['M9 4h6v3H9z', 'M7 5.5H5v15h14v-15h-2', 'm9 13.5 2 2 4-4'],
  list: ['M8 6h12M8 12h12M8 18h12', 'M4 6h.01M4 12h.01M4 18h.01'],
  team: ['M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z', 'M2.5 20a6.5 6.5 0 0 1 13 0', 'M16 4.5a3.5 3.5 0 0 1 0 6.5', 'M18 14a6 6 0 0 1 3.5 6'],
  phone: ['M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z'],
  check: ['m5 12.5 4.5 4.5L19 7.5'],
} as const;

/**
 * One template for every service, solution, about, projects, journal and support page. Each page has its own
 * photos (MARKETING_IMAGES), its own accent colour and one of four layouts, so no two pages look the same:
 * editorial (photo right), reverse (photo left), centered (full photo behind the title) and compact (title
 * above a wide photo).
 */
@Component({
  selector: 'app-marketing-page',
  standalone: true,
  imports: [RouterLink, RevealDirective, CountUpDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './marketing-page.component.html',
  styleUrl: './marketing-page.component.css',
})
export class MarketingPageComponent {
  protected readonly language = inject(LanguageService);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly key = inject(ActivatedRoute).snapshot.data['marketingPage'] as string;
  private readonly baseContent = MARKETING_PAGES[this.key];

  protected readonly img = siteImage;
  protected readonly icons = ICONS;
  protected readonly featureIcons = [ICONS.shield, ICONS.eye, ICONS.headset];
  protected readonly whatsappPath = WHATSAPP_PATH;
  protected readonly phone = '+974 3064 4006';
  protected readonly whatsappHref = 'https://wa.me/97430644006?text=Hello%20Jama%20Go%2C%20I%20would%20like%20a%20free%20site%20survey.';

  protected readonly content = computed(() => {
    const localized = this.language.text(this.baseContent, MARKETING_PAGES_AR[this.key] ?? this.baseContent);
    return { ...localized, ...PAGE_ART_DIRECTION[this.key] };
  });

  protected readonly images = MARKETING_IMAGES[this.key] ?? MARKETING_IMAGES['company'];
  protected readonly layout = PAGE_ART_DIRECTION[this.key]?.layout ?? DEFAULT_LAYOUT;
  protected readonly tone = THEME_TONE[PAGE_ART_DIRECTION[this.key]?.theme ?? 'blue'];

  /** The trust strip on every page: the MOI-SSD badge, then the company's three headline facts. */
  protected readonly promises = computed(() =>
    this.language.text(
      [
        { value: '500+', count: 500, label: 'MOI projects completed', tone: 'jg-c-red', icon: ICONS.shield },
        { value: 'Certified', count: 0, label: 'Engineers in-house', tone: 'jg-c-green', icon: ICONS.team },
        { value: 'Free', count: 0, label: 'Site survey & quotation', tone: 'jg-c-amber', icon: ICONS.clipboard },
      ],
      [
        { value: '500+', count: 500, label: 'مشروع منجز لوزارة الداخلية', tone: 'jg-c-red', icon: ICONS.shield },
        { value: 'معتمدون', count: 0, label: 'مهندسون لدينا', tone: 'jg-c-green', icon: ICONS.team },
        { value: 'مجاناً', count: 0, label: 'معاينة وعرض سعر', tone: 'jg-c-amber', icon: ICONS.clipboard },
      ],
    ),
  );

  constructor() {
    if (!this.baseContent) throw new Error(`Unknown marketing page: ${this.key}`);
    effect(() => {
      const page = this.content();
      this.title.setTitle(`${page.eyebrow} — Jama Go Security`);
      this.meta.updateTag({ name: 'description', content: page.description });
    });
  }
}
