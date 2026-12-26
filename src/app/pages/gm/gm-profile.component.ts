import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { RevealDirective } from '../../directives/reveal.directive';
import { CountUpDirective } from '../../directives/count-up.directive';
import { LanguageService } from '../../services/language.service';
import { siteImage } from '../../utils/site-image';
import { WHATSAPP_PATH } from '../../utils/whatsapp-icon';

/**
 * Profile of Jama Go's General Manager & CEO, Mohammad Abdel Hakeem (/mohammad-abdel-hakeem).
 *
 * Facts on this page come from the company: GM & CEO of Jama Go, MOI Certified Engineer, plans the vision for
 * Jama Go's MOI projects, co-founder of Jama Q Glass (jamaqglass.qa) and of Ahla Haja Restaurant (ahlahaja.qa); 500+ MOI projects is the
 * company's own figure. Contact goes to the company's lines, not his personal ones.
 */
@Component({
  selector: 'app-gm-profile',
  standalone: true,
  imports: [RouterLink, RevealDirective, CountUpDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './gm-profile.component.html',
  styleUrl: './gm-profile.component.css',
})
export class GmProfileComponent {
  protected readonly language = inject(LanguageService);
  protected readonly img = siteImage;
  protected readonly whatsappPath = WHATSAPP_PATH;
  protected readonly whatsappHref = 'https://wa.me/97430644006?text=Hello%20Jama%20Go%2C%20I%20would%20like%20to%20plan%20an%20MOI%20project.';
  protected readonly phoneHref = 'tel:+97430644006';

  protected readonly photo = '/img/team/mohammad-abdel-hakeem.webp';

  protected readonly credentials = [
    { en: 'General Manager & CEO', ar: 'المدير العام والرئيس التنفيذي' },
    { en: 'MOI Certified Engineer', ar: 'مهندس معتمد من وزارة الداخلية' },
    { en: 'Co-founder · Jama Q Glass', ar: 'شريك مؤسس · جاما كيو جلاس' },
    { en: 'Co-founder · Ahla Haja Restaurant', ar: 'شريك مؤسس · مطعم أحلى حاجة' },
  ];

  /** How he sets up every MOI project: the company's own process, which he leads. */
  protected readonly vision = [
    {
      n: '01', tone: 'teal',
      en: 'Plan before the first cable', ar: 'التخطيط قبل أول كابل',
      textEn: 'Every MOI project starts on paper: the right cameras, coverage and storage, designed into the DSA drawings before anything is ordered.',
      textAr: 'يبدأ كل مشروع لوزارة الداخلية على الورق: الكاميرات المناسبة والتغطية والتخزين، مصممة في مخططات DSA قبل طلب أي شيء.',
      icon: 'M7 3h7l5 5v13H7z|M14 3v5h5|M10 13h6|M10 17h6',
    },
    {
      n: '02', tone: 'red',
      en: 'Approval built in', ar: 'الاعتماد جزء من التصميم',
      textEn: 'MOI-SSD requirements are part of the plan from day one, so the DIA inspection is a formality, not a surprise.',
      textAr: 'متطلبات MOI-SSD جزء من الخطة منذ اليوم الأول، فتصبح معاينة DIA إجراءً شكلياً لا مفاجأة.',
      icon: 'M12 3l7 3v5c0 4.6-3 8.4-7 10-4-1.6-7-5.4-7-10V6z|M9 12l2 2 4-4',
    },
    {
      n: '03', tone: 'blue',
      en: 'One team, end to end', ar: 'فريق واحد من البداية للنهاية',
      textEn: 'Design, installation, inspection and service stay with one Jama Go team the client can call — before and long after handover.',
      textAr: 'التصميم والتركيب والمعاينة والصيانة مع فريق جاما جو واحد يتواصل معه العميل — قبل التسليم وبعده بكثير.',
      icon: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z|M2.5 20a6.5 6.5 0 0 1 13 0|M16 4.5a3.5 3.5 0 0 1 0 6.5|M18 14a6 6 0 0 1 3.5 6',
    },
  ];

  protected readonly ventures = [
    {
      tone: 'teal', logo: '/brand/JamaGoLogo-trim.png', panel: 'light',
      nameEn: 'Jama Go Security', nameAr: 'جاما جو للأنظمة الأمنية',
      roleEn: 'General Manager & CEO', roleAr: 'المدير العام والرئيس التنفيذي',
      textEn: 'MOI-SSD approved security contractor on Salwa Road — CCTV, access control and security systems across Qatar.',
      textAr: 'مقاول أنظمة أمنية معتمد من MOI-SSD في شارع سلوى — كاميرات مراقبة وتحكم بالدخول وأنظمة أمنية في جميع أنحاء قطر.',
      link: '/',
      href: null,
    },
    {
      tone: 'blue', logo: '/img/ventures/jama-q-glass-logo.webp', panel: 'black',
      nameEn: 'Jama Q Glass', nameAr: 'جاما كيو جلاس',
      roleEn: 'Co-founder', roleAr: 'شريك مؤسس',
      textEn: 'Glass solutions for homes and businesses in Doha — tempered and soundproof glass, shower cabins and glass doors, mirrors and glass facades.',
      textAr: 'حلول زجاجية للمنازل والشركات في الدوحة — زجاج مقسّى وعازل للصوت، كبائن استحمام وأبواب زجاجية، مرايا وواجهات زجاجية.',
      link: null,
      href: 'https://jamaqglass.qa/',
    },
    {
      tone: 'red', logo: '/img/ventures/ahla-haja-logo.png', panel: 'warm',
      nameEn: 'Ahla Haja Restaurant', nameAr: 'مطعم أحلى حاجة',
      roleEn: 'Co-founder', roleAr: 'شريك مؤسس',
      textEn: 'North African restaurant in Doha — Moroccan, Algerian, Tunisian and Egyptian dishes, tagines slow-cooked in clay. Dine in and delivery.',
      textAr: 'مطعم من شمال أفريقيا في الدوحة — أطباق مغربية وجزائرية وتونسية ومصرية، وطواجن تُطهى ببطء في الفخار. تناول في المطعم وتوصيل.',
      link: null,
      href: 'https://ahlahaja.qa/',
    },
  ];

  /** Where he is taking Jama Go next. A draft for the GM to approve before it goes live. */
  protected readonly ahead = [
    {
      tone: 'teal',
      en: 'Smarter security', ar: 'أمن أذكى',
      textEn: 'Bringing the newest camera, access and smart-building technology to Qatar — always designed to MOI-SSD standard.',
      textAr: 'نقل أحدث تقنيات الكاميرات والتحكم بالدخول والمباني الذكية إلى قطر — مصممة دائماً وفق معايير MOI-SSD.',
      icon: 'M12 3l7 3v5c0 4.6-3 8.4-7 10-4-1.6-7-5.4-7-10V6z|M9 12l2 2 4-4',
    },
    {
      tone: 'blue',
      en: 'Growing the team', ar: 'تنمية الفريق',
      textEn: 'Training more certified engineers and MOI specialists in Doha, so every project gets experts, not just installers.',
      textAr: 'تدريب المزيد من المهندسين المعتمدين ومتخصصي وزارة الداخلية في الدوحة، ليحصل كل مشروع على خبراء لا مجرد فنيين.',
      icon: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z|M2.5 20a6.5 6.5 0 0 1 13 0|M16 4.5a3.5 3.5 0 0 1 0 6.5|M18 14a6 6 0 0 1 3.5 6',
    },
    {
      tone: 'red',
      en: 'Closer to every client', ar: 'أقرب إلى كل عميل',
      textEn: 'Faster surveys, clearer quotations and service that stays with the client for years after handover.',
      textAr: 'معاينات أسرع وعروض أسعار أوضح وخدمة ترافق العميل لسنوات بعد التسليم.',
      icon: 'M4 14v-2a8 8 0 0116 0v2|M4 14h3v5H4z|M17 14h3v5h-3z',
    },
  ];

  protected readonly values = [
    { en: 'Honest advice', ar: 'نصيحة صادقة', textEn: 'Recommend what the site needs — never the most expensive option on the shelf.', textAr: 'نوصي بما يحتاجه الموقع — لا بالخيار الأغلى.' },
    { en: 'Done properly', ar: 'تنفيذ متقن', textEn: 'Neat cabling, tested equipment and a clear handover on every job.', textAr: 'تمديدات مرتبة ومعدات مُختبرة وتسليم واضح في كل مشروع.' },
    { en: 'Here after handover', ar: 'معك بعد التسليم', textEn: 'Service, maintenance and AMC from the same team, across Qatar.', textAr: 'خدمة وصيانة وعقود سنوية من الفريق نفسه في جميع أنحاء قطر.' },
  ];

  constructor() {
    const title = inject(Title);
    const meta = inject(Meta);
    effect(() => {
      title.setTitle(this.language.text(
        'Mohammad Abdel Hakeem — General Manager & CEO | Jama Go Security, Qatar',
        'محمد عبد الحكيم — المدير العام والرئيس التنفيذي | جاما جو للأنظمة الأمنية، قطر'));
      meta.updateTag({
        name: 'description',
        content: this.language.text(
          'Mohammad Abdel Hakeem, General Manager & CEO of Jama Go Security and MOI Certified Engineer, plans the vision behind Jama Go\'s MOI projects in Qatar. Co-founder of Jama Q Glass and Ahla Haja Restaurant.',
          'محمد عبد الحكيم، المدير العام والرئيس التنفيذي لجاما جو ومهندس معتمد من وزارة الداخلية، يرسم رؤية مشاريع جاما جو لوزارة الداخلية في قطر. شريك مؤسس لجاما كيو جلاس ومطعم أحلى حاجة.'),
      });
    });
  }

  protected paths(d: string): string[] {
    return d.split('|');
  }
}
