import type { Locale } from "./config";

export function interpolate(template: string, vars: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in vars ? String(vars[key]) : match,
  );
}

export type Dictionary = {
  header: {
    unitLabel: string;
    bookNow: string;
    /** Versão curta para a barra local no telemóvel. */
    bookShort: string;
    cart: string;
    language: string;
    /** Rótulo acessível do ícone que leva ao cartão fidelidade. */
    loyalty: string;
    /** Última opção do seletor: volta à página com as duas casas. */
    allUnits: string;
  };
  hero: {
    leadingLine: string;
    tagline1: string;
    tagline2: string;
    /** Estado calculado a partir do horário real. `{time}`, `{day}`. */
    openUntil: string;
    opensToday: string;
    opensOn: string;
    viewProducts: string;
    bookWith: string;
    subtext: string;
  };
  cta: {
    book: string;
    /** Botão fixo, para quem já tem cartão: leva ao cartão. */
    points: string;
    /** Botão fixo, para quem ainda não tem: leva ao programa. */
    getPoints: string;
  };
  footer: {
    since: string;
    unitLabel: string;
    navigate: string;
    home: string;
    social: string;
    rights: string;
    privacy: string;
    terms: string;
    madeIn: string;
  };
  home: {
    tagline: string;
    title: string;
    subtitle: string;
    noUnitsTitle: string;
    noUnitsDesc: string;
  };
  marquee: string[];
  stats: {
    years: string;
  };
  homeLanding: {
    h1: string;
    intro: string;
    chooseUnit: string;
    chooseUnitSubtitle: string;
    servicesEyebrow: string;
    servicesTitle: string;
    servicesSubtitle: string;
    /** Alinhado por posição com `SERVICE_TILES` em src/lib/catalog/paginas-servico.ts. */
    services: string[];
    fromPrice: string;
    allServices: string;
    unitsEyebrow: string;
    unitsTitle: string;
    unitsSubtitle: string;
    viewUnit: string;
    viewTeam: string;
    viewContact: string;
    hoursTitle: string;
  };
  whyUs: {
    eyebrow: string;
    titleLine1: string;
    titleLine2: string;
    subtitle: string;
    features: { title: string; desc: string }[];
  };
  team: {
    eyebrow: string;
    title: string;
    subtitle: string;
    viewAll: string;
    specialistIn: string;
    defaultSpeciality: string;
  };
  shop: {
    eyebrow: string;
    title: string;
    subtitle: string;
    soldOut: string;
  };
  barbeirosPage: {
    eyebrow: string;
    title: string;
    subtitle: string;
    comingSoon: string;
  };
  barberDetail: {
    back: string;
    bookIntro: string;
    /** Lista no fim da página de um barbeiro. */
    others: string;
  };
  contato: {
    eyebrow: string;
    title: string;
    subtitleWithAddress: string;
    subtitleNoAddress: string;
    address: string;
    phone: string;
    whatsapp: string;
    social: string;
    notSet: string;
    mapsLink: string;
    whatsappLink: string;
    hoursTitle: string;
    closed: string;
    days: {
      mon: string;
      tue: string;
      wed: string;
      thu: string;
      fri: string;
      sat: string;
      sun: string;
    };
    daysShort: {
      mon: string;
      tue: string;
      wed: string;
      thu: string;
      fri: string;
      sat: string;
      sun: string;
    };
  };
  nav: {
    services: string;
    team: string;
    contact: string;
    home: string;
  };
  unitPage: {
    pricesEyebrow: string;
    pricesTitle: string;
    pricesSubtitle: string;
    groups: { cortes: string; combos: string; barba: string; outros: string };
    whereEyebrow: string;
    whereTitle: string;
    faqEyebrow: string;
    faqTitle: string;
  };
  /** Perguntas frequentes da página de unidade. Respostas só com dados reais. */
  faq: {
    qBook: string;
    aBook: string;
    qFade: string;
    aFade: string;
    qBeard: string;
    aBeard: string;
    qHours: string;
    aHours: string;
    qWhere: string;
    aWhere: string;
  };
  productDetail: {
    back: string;
    share: string;
    whatsappNote: string;
    otherProducts: string;
    shareWhatsapp: string;
    shareFacebook: string;
    sharePinterest: string;
  };
  cart: {
    eyebrow: string;
    title: string;
    empty: string;
    viewProducts: string;
    remove: string;
    decrease: string;
    increase: string;
    each: string;
    summary: string;
    /** "Artigos" — contagem no resumo. */
    items: string;
    subtotal: string;
    total: string;
    checkout: string;
    clearCart: string;
    confirmNote: string;
    whatsappNotConfigured: string;
  };
  productActions: {
    decrease: string;
    increase: string;
    addToCart: string;
    addedToCart: string;
    viewCart: string;
  };
  /** Textos do desenho de 2026 (home, página de unidade, programa). */
  site: {
    home: {
      eyebrow: string; title1: string; title2: string; intro: string;
      bothOpen: string; oneOpen: string; allClosed: string;
      barbers: string; services: string; care: string; cutsBeard: string; combosFrom: string;
      view: string; loyaltyTitle: string; loyaltyText: string; loyaltyTextPlain: string;
    };
    hero: {
      title1: string; title2: string; withCare: string; basic: string; book: string; bookPoints: string;
      primary: string; secondary: string; since: string; barber: string; barbers: string;
      cutFrom: string; combosFrom: string;
    };
    menu: { eyebrow: string; title: string; care: string; points: string; note: string; notePoints: string };
    team: { eyebrow: string; title: string; titleOne: string; swipe: string; bookWith: string; role: string; profile: string };
    loyalty: {
      badge: string; title: string; text: string; signup: string; instagram: string; pts: string;
      calcTitle: string; calcHint: string; calcStart: string; calcStartSignup: string; calcStartNone: string;
      calcMissing: string; calcReached: string; more: string; cuts: string; orCombo: string;
      cta: string; ctaPlain: string; haveAccount: string; signIn: string; myCard: string;
      earnTitle: string; rewardsTitle: string; rewardsEmpty: string;
    };
    /** Ranking do mês do Of Brothers Club, na página da unidade. `{month}` = nome do mês. */
    ranking: {
      eyebrow: string; title: string; text: string; emptyTitle: string; emptyText: string;
      full: string; join: string; lastCrown: string; privacy: string; podium: string;
    };
    shop: { eyebrow: string; title: string; text: string; textPoints: string; orPoints: string };
    gallery: { title: string; alt: string };
    reviews: { eyebrow: string; title: string; count: string; stars: string; source: string; unitLink: string; write: string; writeLabel: string };
    visit: {
      title: string; today: string; directions: string; call: string; closed: string;
      /** Mapa da unidade: título acessível, botão e aviso de que vem do Google. */
      map: string; showMap: string; mapNote: string;
    };
    faq: { title: string; qRedeem: string; aRedeem: string; qWhen: string; aWhen: string; qOther: string; aOther: string };
    footer: { loyalty: string; madeIn: string };
    bar: { book: string; whatsapp: string };
  };
  cookieBanner: {
    message: string;
    policyLink: string;
    reject: string;
    accept: string;
    dialogLabel: string;
  };
};

export const dictionaries: Record<Locale, Dictionary> = {
  pt: {
    header: {
      unitLabel: "Unidade",
      bookNow: "Agendar agora",
      bookShort: "Agendar",
      cart: "Carrinho",
      language: "Idioma",
      loyalty: "Cartão fidelidade",
      allUnits: "Todas as barbearias",
    },
    hero: {
      leadingLine: "Barbearia em Leiria",
      tagline1: "Cortes que ficam.",
      tagline2: "Estilo que dura.",
      openUntil: "Aberto agora · fecha às {time}",
      opensToday: "Fechado agora · abre hoje às {time}",
      opensOn: "Fechado · abre {day} às {time}",
      viewProducts: "Ver produtos",
      bookWith: "Agendar com {name}",
      subtext: "{years}+ anos de ofício. Corte, degradê e barba, com marcação online.",
    },
    cta: {
      book: "Agendar corte",
      points: "Os meus pontos",
      getPoints: "Obter pontos",
    },
    footer: {
      since: "Barbearia Of Brothers · Desde 2012",
      unitLabel: "Unidade",
      navigate: "Navegar",
      home: "Início",
      social: "Social",
      rights: "© {year} Barbearia Of Brothers. Todos os direitos reservados.",
      privacy: "Privacidade",
      terms: "Termos",
      madeIn: "Feito com ✂ em Leiria",
    },
    home: {
      tagline: "Desde 2012",
      title: "Escolha a sua unidade.",
      subtitle:
        "Agende online, conheça a equipa e veja os produtos disponíveis na unidade mais conveniente para si.",
      noUnitsTitle: "Nenhuma unidade ativa",
      noUnitsDesc:
        "Ainda não há unidades públicas disponíveis. Entre no painel administrativo para ativar ou criar uma unidade.",
    },
    homeLanding: {
      h1: "Barbearia em Leiria desde 2012",
      intro:
        "A Of Brothers é uma barbearia em Leiria com duas unidades. Degradê, corte tradicional e barba, com marcação online em menos de um minuto.",
      chooseUnit: "Escolha a sua unidade",
      chooseUnitSubtitle:
        "Somos duas casas em Leiria. Escolha a mais perto de si para agendar, conhecer a equipa e ver os produtos.",
      servicesEyebrow: "Serviços",
      servicesTitle: "O que fazemos.",
      servicesSubtitle:
        "Do corte clássico ao degradê moderno, com o tempo que cada detalhe exige.",
      services: [
        "Degradê",
        "Corte tradicional",
        "Barba",
        "Barboterapia",
        "Sobrancelha",
        "Combos",
      ],
      fromPrice: "desde {price}",
      allServices: "Ver todos os serviços e preços →",
      unitsEyebrow: "Onde estamos",
      unitsTitle: "As nossas unidades em Leiria.",
      unitsSubtitle: "Moradas, horários e contactos das duas casas.",
      viewUnit: "Ver unidade",
      viewTeam: "Ver equipa",
      viewContact: "Contactos",
      hoursTitle: "Horário",
    },
    marquee: [
      "DEGRADÊ",
      "CORTE TRADICIONAL",
      "BARBA",
      "BARBOTERAPIA",
      "SOBRANCELHA",
      "COMBOS",
    ],
    stats: {
      years: "anos abertos",
    },
    whyUs: {
      eyebrow: "Porquê nós",
      titleLine1: "Mais do que um corte.",
      titleLine2: "Uma experiência.",
      subtitle:
        "Desde 2012 que ajudamos os homens de Leiria a sentirem-se bem na pele. Aqui não há pressa — há ritual.",
      features: [
        {
          title: "Desde 2012 em Leiria",
          desc: "Abrimos em 2012 e continuamos no mesmo ofício: cortes e barbas feitos com o tempo que pedem.",
        },
        {
          title: "Equipa dedicada",
          desc: "Barbeiros focados em degradê, corte tradicional e barba. Cada um com o seu estilo.",
        },
        {
          title: "Marcação em 1 minuto",
          desc: "Marque online pelo Buk quando quiser. Sem esperas ao telefone — só o seu horário reservado.",
        },
        {
          title: "Produtos profissionais",
          desc: "Os produtos que usamos na cadeira estão à venda. Leve a experiência para casa.",
        },
      ],
    },
    team: {
      eyebrow: "A equipa",
      title: "Os barbeiros desta unidade.",
      subtitle:
        "Escolha um profissional e marque diretamente. Cada barbeiro tem o seu estilo e a sua agenda.",
      viewAll: "Ver todos os barbeiros →",
      specialistIn: "Especialista em {speciality}.",
      defaultSpeciality: "corte e barba",
    },
    shop: {
      eyebrow: "Loja",
      title: "Produtos profissionais à venda.",
      subtitle:
        "Os mesmos produtos que usamos no salão. Encomende por WhatsApp e levante na unidade ou receba em casa.",
      soldOut: "Esgotado",
    },
    barbeirosPage: {
      eyebrow: "A equipa",
      title: "Os nossos barbeiros.",
      subtitle:
        "Escolha o seu barbeiro e marque diretamente online.",
      comingSoon: "Em breve a nossa equipa estará disponível aqui.",
    },
    barberDetail: {
      back: "Voltar à equipa",
      bookIntro: "Marca diretamente com {name} e escolhe o dia e a hora que te der jeito.",
      others: "Outros barbeiros",
    },
    contato: {
      eyebrow: "Contacto",
      title: "Como nos encontrar.",
      subtitleWithAddress: "Estamos em {address}. Agende online ou fale connosco diretamente.",
      subtitleNoAddress: "Agende online ou fale connosco diretamente.",
      address: "Morada",
      phone: "Telefone",
      whatsapp: "WhatsApp",
      social: "Social",
      notSet: "A definir.",
      mapsLink: "Ver no Google Maps →",
      whatsappLink: "Falar no WhatsApp →",
      hoursTitle: "Horário",
      closed: "Fechado",
      days: {
        mon: "Segunda",
        tue: "Terça",
        wed: "Quarta",
        thu: "Quinta",
        fri: "Sexta",
        sat: "Sábado",
        sun: "Domingo",
      },
      daysShort: { mon: "Seg", tue: "Ter", wed: "Qua", thu: "Qui", fri: "Sex", sat: "Sáb", sun: "Dom" },
    },
    nav: {
      services: "Serviços",
      team: "Equipa",
      contact: "Contacto",
      home: "Início",
    },
    unitPage: {
      pricesEyebrow: "Serviços e preços",
      pricesTitle: "Preçário desta unidade.",
      pricesSubtitle: "Os mesmos preços que vês ao marcar no Buk.",
      groups: { cortes: "Cortes", combos: "Combos", barba: "Barba", outros: "Outros serviços" },
      whereEyebrow: "Onde estamos",
      whereTitle: "Morada, horário e contactos.",
      faqEyebrow: "Perguntas frequentes",
      faqTitle: "O que nos perguntam.",
    },
    faq: {
      qBook: "Como marco na {unit}?",
      aBook: "Online, pelo Buk da unidade, no botão «{cta}». Escolhes o serviço, o dia e a hora.",
      qFade: "Quanto custa um degradê na {unit}?",
      aFade: "O degradê custa {price}. Com barba tradicional, {combo}.",
      qBeard: "Quanto custa a barba na {unit}?",
      aBeard: "A partir de {price}.",
      qHours: "Qual é o horário da {unit}?",
      aHours: "{hours}.",
      qWhere: "Onde fica a {unit}?",
      aWhere: "Na {address}.",
    },
    productDetail: {
      back: "Voltar à loja",
      share: "Partilhar:",
      whatsappNote: "Encomendas confirmadas por WhatsApp. Levantamento na barbearia ou envio para casa.",
      otherProducts: "Outros produtos",
      shareWhatsapp: "Partilhar no WhatsApp",
      shareFacebook: "Partilhar no Facebook",
      sharePinterest: "Partilhar no Pinterest",
    },
    cart: {
      eyebrow: "Carrinho",
      title: "O teu pedido",
      empty: "O teu carrinho está vazio.",
      viewProducts: "Ver produtos",
      remove: "Remover",
      decrease: "Diminuir",
      increase: "Aumentar",
      each: "cada",
      summary: "Resumo",
      items: "Artigos",
      subtotal: "Subtotal",
      total: "Total",
      checkout: "Concluir via WhatsApp",
      clearCart: "Esvaziar carrinho",
      confirmNote: "Confirmamos disponibilidade e o melhor método de levantamento por WhatsApp.",
      whatsappNotConfigured: "WhatsApp não configurado para esta unidade.",
    },
    productActions: {
      decrease: "Diminuir",
      increase: "Aumentar",
      addToCart: "Adicionar ao carrinho",
      addedToCart: "Adicionado ao carrinho",
      viewCart: "Ver carrinho",
    },
    site: {
      home: {
        eyebrow: "Barbearia em Leiria · desde 2012",
        title1: "Escolhe a tua",
        title2: "barbearia.",
        intro: "Barbearia e cabeleireiro masculino em Leiria: duas casas, o mesmo ritual. Escolhe a tua para veres preços, barbeiros e marcar em menos de um minuto.",
        bothOpen: "As duas abertas · até às {time}",
        oneOpen: "Unidade {n} aberta · até às {time}",
        allClosed: "Fechadas · abrem {day} às {time}",
        barbers: "{n} barbeiros",
        services: "{n} serviços",
        care: "Tratamentos",
        cutsBeard: "Cortes e barba",
        combosFrom: "Combos desde {price}",
        view: "Ver {name}",
        loyaltyTitle: "Cada corte conta pontos",
        loyaltyText: "Conta grátis = {n} pts de boas-vindas. Troca por cortes, descontos e brindes.",
        loyaltyTextPlain: "Cria conta grátis e troca os pontos por cortes, descontos e brindes.",
      },
      hero: {
        title1: "O teu corte.",
        title2: "Sem pressa.",
        withCare: "Degradê, corte na tesoura, barba e tratamentos na {street}.",
        basic: "Degradê, corte tradicional e barba na {street}.",
        book: "Marcas em menos de um minuto.",
        bookPoints: "Marcas em menos de um minuto e ganhas pontos em cada visita.",
        primary: "Marcar agora",
        secondary: "Ver preços",
        since: "desde",
        barber: "barbeiro",
        barbers: "barbeiros",
        cutFrom: "corte desde",
        combosFrom: "combos desde",
      },
      menu: {
        eyebrow: "Serviços",
        title: "Escolhe o teu ritual",
        care: "Tratamentos",
        points: "+{n} pontos",
        note: "Toca num serviço para marcar no Buk.",
        notePoints: "Toca num serviço para marcar no Buk. Os pontos são somados à tua conta no fim do serviço.",
      },
      team: {
        eyebrow: "Equipa",
        title: "Escolhe o teu barbeiro",
        titleOne: "O teu barbeiro",
        swipe: "desliza",
        bookWith: "Marcar com {name}",
        role: "Barbeiro",
        profile: "Ver perfil de {name}",
      },
      loyalty: {
        badge: "Cartão fidelidade",
        title: "Cada corte conta pontos",
        text: "Sem cartão de papel. Cria conta grátis e troca os pontos por cortes, descontos e brindes da casa.",
        signup: "Criar conta",
        instagram: "Seguir no Instagram",
        pts: "pts",
        calcTitle: "Quanto falta para…?",
        calcHint: "Escolhe uma recompensa.",
        calcStart: "Conta + Instagram = {n} pts.",
        calcStartSignup: "Conta = {n} pts.",
        calcStartNone: "Começas com 0 pts.",
        calcMissing: "Faltam {m} pts para {reward}.",
        calcReached: "Já chega para {reward}.",
        more: "Cada serviço soma mais.",
        cuts: "cortes",
        orCombo: "ou corte + barba",
        cta: "Criar conta grátis · +{n} pts",
        ctaPlain: "Criar conta grátis",
        haveAccount: "Já tens conta?",
        signIn: "Iniciar sessão",
        myCard: "Ver o meu cartão",
        earnTitle: "Como ganhar pontos",
        rewardsTitle: "Recompensas",
        rewardsEmpty: "Recompensas em preparação.",
      },
      ranking: {
        eyebrow: "Of Brothers Club",
        title: "Ranking de {month}",
        text: "Quem mais visitar a barbearia este mês leva a coroa 👑. Recomeça no dia 1.",
        emptyTitle: "Ainda ninguém este mês",
        emptyText: "A tua próxima visita pode pôr-te no topo.",
        full: "Ver ranking completo",
        join: "Criar cartão e participar",
        lastCrown: "Coroa de {month}",
        privacy: "Só aparece quem escolhe participar, com o nome abreviado. Ninguém vê as visitas dos outros.",
        podium: "Pódio de {month}",
      },
      shop: {
        eyebrow: "Loja",
        title: "Leva a casa contigo",
        text: "Os produtos que usamos na cadeira. Encomenda por WhatsApp e levanta na unidade.",
        textPoints: "Os produtos que usamos na cadeira. Também os podes trocar por pontos.",
        orPoints: "ou {n} pts",
      },
      gallery: {
        title: "Trabalhos",
        alt: "Trabalho {n} da {unit}",
      },
      reviews: {
        eyebrow: "Avaliações no Google",
        title: "O que dizem os clientes",
        count: "{n} avaliações",
        stars: "{n} de 5 estrelas",
        source: "Avaliações do Google Maps, das mais recentes.",
        unitLink: "Ver as avaliações da {unit} no Google",
        write: "Deixar avaliação",
        writeLabel: "Deixar uma avaliação da {unit} no Google",
      },
      visit: {
        title: "Visita-nos",
        today: "hoje",
        directions: "Direções",
        map: "Mapa da {unit}",
        showMap: "Mostrar mapa",
        mapNote: "O mapa é carregado a partir do Google Maps.",
        call: "Ligar",
        closed: "Fechado",
      },
      faq: {
        title: "Perguntas",
        qRedeem: "Como troco os meus pontos?",
        aRedeem: "No teu cartão, em A minha conta. Escolhes a recompensa, os pontos são descontados e recebes um código para mostrar ao balcão.",
        qWhen: "Quando recebo os pontos de um serviço?",
        aWhen: "No fim do serviço. Mostras o QR do teu cartão e o barbeiro soma os pontos na hora.",
        qOther: "Têm outra unidade?",
        aOther: "Sim. A {name} fica na {address}.",
      },
      footer: {
        loyalty: "Cartão fidelidade",
        madeIn: "Feito com tesoura em Leiria",
      },
      bar: {
        book: "Agendar no Buk",
        whatsapp: "Falar no WhatsApp",
      },
    },
    cookieBanner: {
      message: "Usamos cookies e análise de tráfego para melhorar a experiência.",
      policyLink: "Política de privacidade",
      reject: "Rejeitar",
      accept: "Aceitar todos",
      dialogLabel: "Consentimento de cookies",
    },
  },
  en: {
    header: {
      unitLabel: "Unit",
      bookNow: "Book now",
      bookShort: "Book",
      cart: "Cart",
      language: "Language",
      loyalty: "Loyalty card",
      allUnits: "All locations",
    },
    hero: {
      leadingLine: "Barbershop in Leiria",
      tagline1: "Cuts that last.",
      tagline2: "Style that endures.",
      openUntil: "Open now · closes at {time}",
      opensToday: "Closed now · opens today at {time}",
      opensOn: "Closed · opens {day} at {time}",
      viewProducts: "View products",
      bookWith: "Book with {name}",
      subtext: "{years}+ years of craft. Haircuts, fades and beards, with online booking.",
    },
    cta: {
      book: "Book a haircut",
      points: "My points",
      getPoints: "Get points",
    },
    footer: {
      since: "Barbearia Of Brothers · Since 2012",
      unitLabel: "Unit",
      navigate: "Navigate",
      home: "Home",
      social: "Social",
      rights: "© {year} Barbearia Of Brothers. All rights reserved.",
      privacy: "Privacy",
      terms: "Terms",
      madeIn: "Made with ✂ in Leiria",
    },
    home: {
      tagline: "Since 2012",
      title: "Choose your unit.",
      subtitle:
        "Book online, meet the team and browse the products available at the unit most convenient for you.",
      noUnitsTitle: "No active units",
      noUnitsDesc:
        "There are no public units available yet. Log in to the admin panel to activate or create a unit.",
    },
    homeLanding: {
      h1: "Barbershop in Leiria since 2012",
      intro:
        "Of Brothers is a barbershop in Leiria with two locations. Fades, classic cuts and beards, with online booking in under a minute.",
      chooseUnit: "Choose your location",
      chooseUnitSubtitle:
        "We have two shops in Leiria. Pick the closest one to book, meet the team and browse products.",
      servicesEyebrow: "Services",
      servicesTitle: "What we do.",
      servicesSubtitle:
        "From the classic cut to the modern fade, with the time each detail deserves.",
      services: [
        "Fade",
        "Classic cut",
        "Beard",
        "Beard therapy",
        "Eyebrows",
        "Combos",
      ],
      fromPrice: "from {price}",
      allServices: "See all services and prices →",
      unitsEyebrow: "Where we are",
      unitsTitle: "Our locations in Leiria.",
      unitsSubtitle: "Addresses, opening hours and contacts for both shops.",
      viewUnit: "View location",
      viewTeam: "View team",
      viewContact: "Contact",
      hoursTitle: "Opening hours",
    },
    marquee: [
      "FADE",
      "CLASSIC CUT",
      "BEARD",
      "BEARD THERAPY",
      "EYEBROWS",
      "COMBOS",
    ],
    stats: {
      years: "years open",
    },
    whyUs: {
      eyebrow: "Why us",
      titleLine1: "More than a haircut.",
      titleLine2: "An experience.",
      subtitle:
        "Since 2012 we've helped the men of Leiria feel good in their own skin. There's no rush here — only ritual.",
      features: [
        {
          title: "In Leiria since 2012",
          desc: "We opened in 2012 and we're still at the same craft: cuts and beards done with the time they need.",
        },
        {
          title: "Dedicated team",
          desc: "Barbers focused on fades, classic cuts and beards. Each with their own style.",
        },
        {
          title: "Book in 1 minute",
          desc: "Book online via Buk whenever you like. No waiting on the phone — just your reserved slot.",
        },
        {
          title: "Professional products",
          desc: "The products we use in the chair are for sale. Take the experience home.",
        },
      ],
    },
    team: {
      eyebrow: "The team",
      title: "The barbers at this unit.",
      subtitle: "Pick a professional and book directly. Every barber has their own style and schedule.",
      viewAll: "See all barbers →",
      specialistIn: "Specialist in {speciality}.",
      defaultSpeciality: "haircuts and beards",
    },
    shop: {
      eyebrow: "Shop",
      title: "Professional products for sale.",
      subtitle: "The same products we use in the salon. Order via WhatsApp and pick up at the unit or get it delivered.",
      soldOut: "Sold out",
    },
    barbeirosPage: {
      eyebrow: "The team",
      title: "Our barbers.",
      subtitle: "Choose your barber and book directly online.",
      comingSoon: "Our team will be available here soon.",
    },
    barberDetail: {
      back: "Back to barbers",
      bookIntro: "Book directly with {name} and choose the day and time that suits you.",
      others: "Other barbers",
    },
    contato: {
      eyebrow: "Contact",
      title: "How to find us.",
      subtitleWithAddress: "We're at {address}. Book online or talk to us directly.",
      subtitleNoAddress: "Book online or talk to us directly.",
      address: "Address",
      phone: "Phone",
      whatsapp: "WhatsApp",
      social: "Social",
      notSet: "To be set.",
      mapsLink: "View on Google Maps →",
      whatsappLink: "Chat on WhatsApp →",
      hoursTitle: "Hours",
      closed: "Closed",
      days: {
        mon: "Monday",
        tue: "Tuesday",
        wed: "Wednesday",
        thu: "Thursday",
        fri: "Friday",
        sat: "Saturday",
        sun: "Sunday",
      },
      daysShort: { mon: "Mon", tue: "Tue", wed: "Wed", thu: "Thu", fri: "Fri", sat: "Sat", sun: "Sun" },
    },
    nav: {
      services: "Services",
      team: "Team",
      contact: "Contact",
      home: "Home",
    },
    unitPage: {
      pricesEyebrow: "Services and prices",
      pricesTitle: "Price list for this location.",
      pricesSubtitle: "The same prices you see when booking on Buk.",
      groups: { cortes: "Haircuts", combos: "Combos", barba: "Beard", outros: "Other services" },
      whereEyebrow: "Where we are",
      whereTitle: "Address, hours and contacts.",
      faqEyebrow: "FAQ",
      faqTitle: "What people ask us.",
    },
    faq: {
      qBook: "How do I book at {unit}?",
      aBook: "Online, through the location's Buk page, using the “{cta}” button. Choose the service, day and time.",
      qFade: "How much is a fade at {unit}?",
      aFade: "A fade costs {price}. With a traditional beard, {combo}.",
      qBeard: "How much is a beard at {unit}?",
      aBeard: "From {price}.",
      qHours: "What are the opening hours at {unit}?",
      aHours: "{hours}.",
      qWhere: "Where is {unit}?",
      aWhere: "At {address}.",
    },
    productDetail: {
      back: "Back to products",
      share: "Share:",
      whatsappNote: "✂ Orders confirmed via WhatsApp. Pick up at the barbershop or have it delivered.",
      otherProducts: "Other products",
      shareWhatsapp: "Share on WhatsApp",
      shareFacebook: "Share on Facebook",
      sharePinterest: "Share on Pinterest",
    },
    cart: {
      eyebrow: "Cart",
      title: "Your order",
      empty: "Your cart is empty.",
      viewProducts: "View products",
      remove: "Remove",
      decrease: "Decrease",
      increase: "Increase",
      each: "each",
      summary: "Summary",
      items: "Items",
      subtotal: "Subtotal",
      total: "Total",
      checkout: "Checkout via WhatsApp",
      clearCart: "Clear cart",
      confirmNote: "We'll confirm availability and the best pick-up method over WhatsApp.",
      whatsappNotConfigured: "WhatsApp is not configured for this unit.",
    },
    productActions: {
      decrease: "Decrease",
      increase: "Increase",
      addToCart: "Add to cart",
      addedToCart: "Added to cart",
      viewCart: "View cart",
    },
    site: {
      home: {
        eyebrow: "Barbershop in Leiria · since 2012",
        title1: "Choose your",
        title2: "barbershop.",
        intro: "Two shops in Leiria, the same ritual. Pick yours to see prices, barbers and book in under a minute.",
        bothOpen: "Both open · until {time}",
        oneOpen: "Shop {n} open · until {time}",
        allClosed: "Closed · opens {day} at {time}",
        barbers: "{n} barbers",
        services: "{n} services",
        care: "Treatments",
        cutsBeard: "Cuts and beard",
        combosFrom: "Combos from {price}",
        view: "View {name}",
        loyaltyTitle: "Every cut earns points",
        loyaltyText: "Free account = {n} welcome pts. Swap them for cuts, discounts and gifts.",
        loyaltyTextPlain: "Create a free account and swap points for cuts, discounts and gifts.",
      },
      hero: {
        title1: "Your cut.",
        title2: "No rush.",
        withCare: "Fades, scissor cuts, beard and treatments on {street}.",
        basic: "Fades, classic cuts and beard on {street}.",
        book: "Book in under a minute.",
        bookPoints: "Book in under a minute and earn points on every visit.",
        primary: "Book now",
        secondary: "See prices",
        since: "since",
        barber: "barber",
        barbers: "barbers",
        cutFrom: "cut from",
        combosFrom: "combos from",
      },
      menu: {
        eyebrow: "Services",
        title: "Choose your ritual",
        care: "Treatments",
        points: "+{n} points",
        note: "Tap a service to book on Buk.",
        notePoints: "Tap a service to book on Buk. Points are added to your account after the service.",
      },
      team: {
        eyebrow: "Team",
        title: "Choose your barber",
        titleOne: "Your barber",
        swipe: "swipe",
        bookWith: "Book with {name}",
        role: "Barber",
        profile: "View {name}'s profile",
      },
      loyalty: {
        badge: "Loyalty card",
        title: "Every cut earns points",
        text: "No paper card. Create a free account and swap points for cuts, discounts and gifts.",
        signup: "Create account",
        instagram: "Follow on Instagram",
        pts: "pts",
        calcTitle: "How far to…?",
        calcHint: "Pick a reward.",
        calcStart: "Account + Instagram = {n} pts.",
        calcStartSignup: "Account = {n} pts.",
        calcStartNone: "You start at 0 pts.",
        calcMissing: "{m} pts to go for {reward}.",
        calcReached: "Enough for {reward} already.",
        more: "Every service adds more.",
        cuts: "cuts",
        orCombo: "or cut + beard",
        cta: "Create free account · +{n} pts",
        ctaPlain: "Create free account",
        haveAccount: "Already have an account?",
        signIn: "Sign in",
        myCard: "See my card",
        earnTitle: "How to earn points",
        rewardsTitle: "Rewards",
        rewardsEmpty: "Rewards coming soon.",
      },
      ranking: {
        eyebrow: "Of Brothers Club",
        title: "{month} ranking",
        text: "Whoever visits the barbershop most this month wins the crown 👑. It restarts on the 1st.",
        emptyTitle: "No one yet this month",
        emptyText: "Your next visit could put you at the top.",
        full: "See full ranking",
        join: "Get your card and join",
        lastCrown: "{month} crown",
        privacy: "Only people who choose to take part appear, with a shortened name. Nobody sees anyone else’s visits.",
        podium: "{month} podium",
      },
      shop: {
        eyebrow: "Shop",
        title: "Take it home",
        text: "The products we use in the chair. Order on WhatsApp and pick up at the shop.",
        textPoints: "The products we use in the chair. You can also get them with points.",
        orPoints: "or {n} pts",
      },
      gallery: {
        title: "Our work",
        alt: "Work {n} from {unit}",
      },
      reviews: {
        eyebrow: "Reviews on Google",
        title: "What our clients say",
        count: "{n} reviews",
        stars: "{n} out of 5 stars",
        source: "Reviews from Google Maps, newest first.",
        unitLink: "See {unit} reviews on Google",
        write: "Write a review",
        writeLabel: "Write a review of {unit} on Google",
      },
      visit: {
        title: "Visit us",
        today: "today",
        directions: "Directions",
        map: "Map of {unit}",
        showMap: "Show map",
        mapNote: "The map loads from Google Maps.",
        call: "Call",
        closed: "Closed",
      },
      faq: {
        title: "Questions",
        qRedeem: "How do I redeem my points?",
        aRedeem: "On your card, under My account. Pick the reward, the points are deducted and you get a code to show at the counter.",
        qWhen: "When do I get the points for a service?",
        aWhen: "At the end of the service. Show your card's QR code and the barber adds the points on the spot.",
        qOther: "Do you have another shop?",
        aOther: "Yes. {name} is at {address}.",
      },
      footer: {
        loyalty: "Loyalty card",
        madeIn: "Made with scissors in Leiria",
      },
      bar: {
        book: "Book on Buk",
        whatsapp: "Chat on WhatsApp",
      },
    },
    cookieBanner: {
      message: "We use cookies and traffic analysis to improve your experience.",
      policyLink: "Privacy policy",
      reject: "Reject",
      accept: "Accept all",
      dialogLabel: "Cookie consent",
    },
  },
  fr: {
    header: {
      unitLabel: "Unité",
      bookNow: "Réserver",
      bookShort: "Réserver",
      cart: "Panier",
      language: "Langue",
      loyalty: "Carte de fidélité",
      allUnits: "Toutes les adresses",
    },
    hero: {
      leadingLine: "Barbier à Leiria",
      tagline1: "Des coupes qui durent.",
      tagline2: "Un style qui dure.",
      openUntil: "Ouvert · ferme à {time}",
      opensToday: "Fermé · ouvre aujourd'hui à {time}",
      opensOn: "Fermé · ouvre {day} à {time}",
      viewProducts: "Voir les produits",
      bookWith: "Réserver avec {name}",
      subtext: "{years}+ ans de métier. Coupe, dégradé et barbe, avec réservation en ligne.",
    },
    cta: {
      book: "Réserver une coupe",
      points: "Mes points",
      getPoints: "Obtenir des points",
    },
    footer: {
      since: "Barbearia Of Brothers · Depuis 2012",
      unitLabel: "Unité",
      navigate: "Navigation",
      home: "Accueil",
      social: "Réseaux",
      rights: "© {year} Barbearia Of Brothers. Tous droits réservés.",
      privacy: "Confidentialité",
      terms: "Conditions",
      madeIn: "Fait avec ✂ à Leiria",
    },
    home: {
      tagline: "Depuis 2012",
      title: "Choisissez votre unité.",
      subtitle:
        "Réservez en ligne, découvrez l'équipe et consultez les produits disponibles dans l'unité la plus proche de vous.",
      noUnitsTitle: "Aucune unité active",
      noUnitsDesc:
        "Aucune unité publique n'est disponible pour le moment. Connectez-vous au panneau d'administration pour activer ou créer une unité.",
    },
    homeLanding: {
      h1: "Barbier à Leiria depuis 2012",
      intro:
        "Of Brothers est un salon de barbier à Leiria avec deux adresses. Dégradé, coupe classique et barbe, avec réservation en ligne en moins d'une minute.",
      chooseUnit: "Choisissez votre salon",
      chooseUnitSubtitle:
        "Nous avons deux salons à Leiria. Choisissez le plus proche pour réserver, découvrir l'équipe et voir les produits.",
      servicesEyebrow: "Services",
      servicesTitle: "Ce que nous faisons.",
      servicesSubtitle:
        "De la coupe classique au dégradé moderne, avec le temps que chaque détail mérite.",
      services: [
        "Dégradé",
        "Coupe classique",
        "Barbe",
        "Soin de barbe",
        "Sourcils",
        "Formules",
      ],
      fromPrice: "dès {price}",
      allServices: "Voir toutes les prestations et tarifs →",
      unitsEyebrow: "Où nous trouver",
      unitsTitle: "Nos salons à Leiria.",
      unitsSubtitle: "Adresses, horaires et contacts des deux salons.",
      viewUnit: "Voir le salon",
      viewTeam: "Voir l'équipe",
      viewContact: "Contact",
      hoursTitle: "Horaires",
    },
    marquee: [
      "DÉGRADÉ",
      "COUPE CLASSIQUE",
      "BARBE",
      "SOIN DE BARBE",
      "SOURCILS",
      "FORMULES",
    ],
    stats: {
      years: "ans d'activité",
    },
    whyUs: {
      eyebrow: "Pourquoi nous",
      titleLine1: "Plus qu'une coupe.",
      titleLine2: "Une expérience.",
      subtitle:
        "Depuis 2012, nous aidons les hommes de Leiria à se sentir bien dans leur peau. Ici, pas de précipitation — juste un rituel.",
      features: [
        {
          title: "À Leiria depuis 2012",
          desc: "Ouverts depuis 2012, toujours fidèles au même métier : coupes et barbes réalisées avec le temps qu'il faut.",
        },
        {
          title: "Équipe dédiée",
          desc: "Des barbiers spécialisés en dégradé, coupe classique et barbe. Chacun avec son style.",
        },
        {
          title: "Réservation en 1 minute",
          desc: "Réservez en ligne via Buk quand vous voulez. Pas d'attente au téléphone — juste votre créneau réservé.",
        },
        {
          title: "Produits professionnels",
          desc: "Les produits que nous utilisons au fauteuil sont en vente. Prolongez l'expérience chez vous.",
        },
      ],
    },
    team: {
      eyebrow: "L'équipe",
      title: "Les barbiers de cette unité.",
      subtitle: "Choisissez un professionnel et réservez directement. Chaque barbier a son propre style et son propre agenda.",
      viewAll: "Voir tous les barbiers →",
      specialistIn: "Spécialiste en {speciality}.",
      defaultSpeciality: "coupe et barbe",
    },
    shop: {
      eyebrow: "Boutique",
      title: "Produits professionnels en vente.",
      subtitle: "Les mêmes produits que nous utilisons au salon. Commandez via WhatsApp et récupérez à l'unité ou faites-vous livrer.",
      soldOut: "Épuisé",
    },
    barbeirosPage: {
      eyebrow: "L'équipe",
      title: "Nos barbiers.",
      subtitle: "Choisissez votre barbier et réservez directement en ligne.",
      comingSoon: "Notre équipe sera bientôt disponible ici.",
    },
    barberDetail: {
      back: "Retour aux barbiers",
      bookIntro: "Réservez directement avec {name} et choisissez le jour et l'heure qui vous conviennent.",
      others: "Autres barbiers",
    },
    contato: {
      eyebrow: "Contact",
      title: "Comment nous trouver.",
      subtitleWithAddress: "Nous sommes à {address}. Réservez en ligne ou contactez-nous directement.",
      subtitleNoAddress: "Réservez en ligne ou contactez-nous directement.",
      address: "Adresse",
      phone: "Téléphone",
      whatsapp: "WhatsApp",
      social: "Réseaux",
      notSet: "À définir.",
      mapsLink: "Voir sur Google Maps →",
      whatsappLink: "Discuter sur WhatsApp →",
      hoursTitle: "Horaires",
      closed: "Fermé",
      days: {
        mon: "Lundi",
        tue: "Mardi",
        wed: "Mercredi",
        thu: "Jeudi",
        fri: "Vendredi",
        sat: "Samedi",
        sun: "Dimanche",
      },
      daysShort: { mon: "Lun", tue: "Mar", wed: "Mer", thu: "Jeu", fri: "Ven", sat: "Sam", sun: "Dim" },
    },
    nav: {
      services: "Prestations",
      team: "Équipe",
      contact: "Contact",
      home: "Accueil",
    },
    unitPage: {
      pricesEyebrow: "Prestations et tarifs",
      pricesTitle: "Tarifs de cette adresse.",
      pricesSubtitle: "Les mêmes prix que lors de la réservation sur Buk.",
      groups: { cortes: "Coupes", combos: "Formules", barba: "Barbe", outros: "Autres prestations" },
      whereEyebrow: "Où nous trouver",
      whereTitle: "Adresse, horaires et contacts.",
      faqEyebrow: "Questions fréquentes",
      faqTitle: "Ce qu'on nous demande.",
    },
    faq: {
      qBook: "Comment réserver chez {unit} ?",
      aBook: "En ligne, sur la page Buk de l'adresse, avec le bouton « {cta} ». Choisissez la prestation, le jour et l'heure.",
      qFade: "Combien coûte un dégradé chez {unit} ?",
      aFade: "Le dégradé coûte {price}. Avec barbe traditionnelle, {combo}.",
      qBeard: "Combien coûte la barbe chez {unit} ?",
      aBeard: "À partir de {price}.",
      qHours: "Quels sont les horaires de {unit} ?",
      aHours: "{hours}.",
      qWhere: "Où se trouve {unit} ?",
      aWhere: "Adresse : {address}.",
    },
    productDetail: {
      back: "Retour aux produits",
      share: "Partager :",
      whatsappNote: "✂ Commandes confirmées via WhatsApp. Retrait au salon ou livraison à domicile.",
      otherProducts: "Autres produits",
      shareWhatsapp: "Partager sur WhatsApp",
      shareFacebook: "Partager sur Facebook",
      sharePinterest: "Partager sur Pinterest",
    },
    cart: {
      eyebrow: "Panier",
      title: "Votre commande",
      empty: "Votre panier est vide.",
      viewProducts: "Voir les produits",
      remove: "Retirer",
      decrease: "Diminuer",
      increase: "Augmenter",
      each: "chacun",
      summary: "Résumé",
      items: "Articles",
      subtotal: "Sous-total",
      total: "Total",
      checkout: "Finaliser via WhatsApp",
      clearCart: "Vider le panier",
      confirmNote: "Nous confirmons la disponibilité et le meilleur mode de retrait par WhatsApp.",
      whatsappNotConfigured: "WhatsApp n'est pas configuré pour cette unité.",
    },
    productActions: {
      decrease: "Diminuer",
      increase: "Augmenter",
      addToCart: "Ajouter au panier",
      addedToCart: "Ajouté au panier",
      viewCart: "Voir le panier",
    },
    site: {
      home: {
        eyebrow: "Barbier à Leiria · depuis 2012",
        title1: "Choisis ton",
        title2: "barbier.",
        intro: "Deux salons à Leiria, le même rituel. Choisis le tien pour voir les prix, les barbiers et réserver en moins d'une minute.",
        bothOpen: "Les deux ouverts · jusqu'à {time}",
        oneOpen: "Salon {n} ouvert · jusqu'à {time}",
        allClosed: "Fermés · ouvrent {day} à {time}",
        barbers: "{n} barbiers",
        services: "{n} services",
        care: "Soins",
        cutsBeard: "Coupes et barbe",
        combosFrom: "Combos dès {price}",
        view: "Voir {name}",
        loyaltyTitle: "Chaque coupe rapporte des points",
        loyaltyText: "Compte gratuit = {n} pts de bienvenue. Échange-les contre des coupes, des remises et des cadeaux.",
        loyaltyTextPlain: "Crée un compte gratuit et échange tes points contre des coupes, des remises et des cadeaux.",
      },
      hero: {
        title1: "Ta coupe.",
        title2: "Sans se presser.",
        withCare: "Dégradé, coupe aux ciseaux, barbe et soins, {street}.",
        basic: "Dégradé, coupe classique et barbe, {street}.",
        book: "Tu réserves en moins d'une minute.",
        bookPoints: "Tu réserves en moins d'une minute et tu gagnes des points à chaque visite.",
        primary: "Réserver",
        secondary: "Voir les prix",
        since: "depuis",
        barber: "barbier",
        barbers: "barbiers",
        cutFrom: "coupe dès",
        combosFrom: "combos dès",
      },
      menu: {
        eyebrow: "Services",
        title: "Choisis ton rituel",
        care: "Soins",
        points: "+{n} points",
        note: "Touche un service pour réserver sur Buk.",
        notePoints: "Touche un service pour réserver sur Buk. Les points sont ajoutés à ton compte après le service.",
      },
      team: {
        eyebrow: "Équipe",
        title: "Choisis ton barbier",
        titleOne: "Ton barbier",
        swipe: "glisse",
        bookWith: "Réserver avec {name}",
        role: "Barbier",
        profile: "Voir le profil de {name}",
      },
      loyalty: {
        badge: "Carte de fidélité",
        title: "Chaque coupe rapporte des points",
        text: "Pas de carte papier. Crée un compte gratuit et échange tes points contre des coupes, des remises et des cadeaux.",
        signup: "Créer un compte",
        instagram: "Suivre sur Instagram",
        pts: "pts",
        calcTitle: "Combien manque-t-il pour… ?",
        calcHint: "Choisis une récompense.",
        calcStart: "Compte + Instagram = {n} pts.",
        calcStartSignup: "Compte = {n} pts.",
        calcStartNone: "Tu commences à 0 pt.",
        calcMissing: "Il manque {m} pts pour {reward}.",
        calcReached: "Déjà assez pour {reward}.",
        more: "Chaque service en ajoute.",
        cuts: "coupes",
        orCombo: "ou coupe + barbe",
        cta: "Créer un compte gratuit · +{n} pts",
        ctaPlain: "Créer un compte gratuit",
        haveAccount: "Déjà un compte ?",
        signIn: "Se connecter",
        myCard: "Voir ma carte",
        earnTitle: "Comment gagner des points",
        rewardsTitle: "Récompenses",
        rewardsEmpty: "Récompenses en préparation.",
      },
      ranking: {
        eyebrow: "Of Brothers Club",
        title: "Classement de {month}",
        text: "Celui qui vient le plus souvent ce mois-ci gagne la couronne 👑. Tout repart le 1er.",
        emptyTitle: "Personne pour l’instant ce mois-ci",
        emptyText: "Ta prochaine visite peut te placer en tête.",
        full: "Voir le classement complet",
        join: "Créer ma carte et participer",
        lastCrown: "Couronne de {month}",
        privacy: "Seuls ceux qui choisissent de participer apparaissent, avec un nom abrégé. Personne ne voit les visites des autres.",
        podium: "Podium de {month}",
      },
      shop: {
        eyebrow: "Boutique",
        title: "Emporte-le chez toi",
        text: "Les produits que nous utilisons au fauteuil. Commande par WhatsApp et retire au salon.",
        textPoints: "Les produits que nous utilisons au fauteuil. Tu peux aussi les obtenir avec des points.",
        orPoints: "ou {n} pts",
      },
      gallery: {
        title: "Réalisations",
        alt: "Réalisation {n} de {unit}",
      },
      reviews: {
        eyebrow: "Avis Google",
        title: "Ce que disent nos clients",
        count: "{n} avis",
        stars: "{n} sur 5 étoiles",
        source: "Avis Google Maps, du plus récent au plus ancien.",
        unitLink: "Voir les avis de {unit} sur Google",
        write: "Donner un avis",
        writeLabel: "Donner un avis sur {unit} sur Google",
      },
      visit: {
        title: "Viens nous voir",
        today: "aujourd'hui",
        directions: "Itinéraire",
        map: "Plan de {unit}",
        showMap: "Afficher la carte",
        mapNote: "La carte est chargée depuis Google Maps.",
        call: "Appeler",
        closed: "Fermé",
      },
      faq: {
        title: "Questions",
        qRedeem: "Comment échanger mes points ?",
        aRedeem: "Sur ta carte, dans Mon compte. Tu choisis la récompense, les points sont déduits et tu reçois un code à montrer au comptoir.",
        qWhen: "Quand est-ce que je reçois les points d'un service ?",
        aWhen: "À la fin du service. Tu montres le QR de ta carte et le barbier ajoute les points sur place.",
        qOther: "Vous avez un autre salon ?",
        aOther: "Oui. {name} se trouve {address}.",
      },
      footer: {
        loyalty: "Carte de fidélité",
        madeIn: "Fait aux ciseaux à Leiria",
      },
      bar: {
        book: "Réserver sur Buk",
        whatsapp: "Écrire sur WhatsApp",
      },
    },
    cookieBanner: {
      message: "Nous utilisons des cookies et l'analyse du trafic pour améliorer l'expérience.",
      policyLink: "Politique de confidentialité",
      reject: "Refuser",
      accept: "Tout accepter",
      dialogLabel: "Consentement aux cookies",
    },
  },
  es: {
    header: {
      unitLabel: "Unidad",
      bookNow: "Reservar ahora",
      bookShort: "Reservar",
      cart: "Carrito",
      language: "Idioma",
      loyalty: "Tarjeta de fidelidad",
      allUnits: "Todas las barberías",
    },
    hero: {
      leadingLine: "Barbería en Leiria",
      tagline1: "Cortes que perduran.",
      tagline2: "Estilo que dura.",
      openUntil: "Abierto ahora · cierra a las {time}",
      opensToday: "Cerrado · abre hoy a las {time}",
      opensOn: "Cerrado · abre el {day} a las {time}",
      viewProducts: "Ver productos",
      bookWith: "Reservar con {name}",
      subtext: "{years}+ años de oficio. Corte, degradado y barba, con reserva online.",
    },
    cta: {
      book: "Reservar corte",
      points: "Mis puntos",
      getPoints: "Obtener puntos",
    },
    footer: {
      since: "Barbearia Of Brothers · Desde 2012",
      unitLabel: "Unidad",
      navigate: "Navegar",
      home: "Inicio",
      social: "Social",
      rights: "© {year} Barbearia Of Brothers. Todos los derechos reservados.",
      privacy: "Privacidad",
      terms: "Términos",
      madeIn: "Hecho con ✂ en Leiria",
    },
    home: {
      tagline: "Desde 2012",
      title: "Elige tu unidad.",
      subtitle:
        "Reserva en línea, conoce al equipo y descubre los productos disponibles en la unidad más conveniente para ti.",
      noUnitsTitle: "Ninguna unidad activa",
      noUnitsDesc:
        "Todavía no hay unidades públicas disponibles. Entra en el panel de administración para activar o crear una unidad.",
    },
    homeLanding: {
      h1: "Barbería en Leiria desde 2012",
      intro:
        "Of Brothers es una barbería en Leiria con dos locales. Degradado, corte clásico y barba, con reserva online en menos de un minuto.",
      chooseUnit: "Elige tu local",
      chooseUnitSubtitle:
        "Tenemos dos locales en Leiria. Elige el más cercano para reservar, conocer al equipo y ver los productos.",
      servicesEyebrow: "Servicios",
      servicesTitle: "Lo que hacemos.",
      servicesSubtitle:
        "Del corte clásico al degradado moderno, con el tiempo que cada detalle merece.",
      services: [
        "Degradado",
        "Corte clásico",
        "Barba",
        "Barboterapia",
        "Cejas",
        "Combos",
      ],
      fromPrice: "desde {price}",
      allServices: "Ver todos los servicios y precios →",
      unitsEyebrow: "Dónde estamos",
      unitsTitle: "Nuestros locales en Leiria.",
      unitsSubtitle: "Direcciones, horarios y contactos de los dos locales.",
      viewUnit: "Ver local",
      viewTeam: "Ver equipo",
      viewContact: "Contacto",
      hoursTitle: "Horario",
    },
    marquee: [
      "DEGRADADO",
      "CORTE CLÁSICO",
      "BARBA",
      "BARBOTERAPIA",
      "CEJAS",
      "COMBOS",
    ],
    stats: {
      years: "años abiertos",
    },
    whyUs: {
      eyebrow: "Por qué nosotros",
      titleLine1: "Más que un corte.",
      titleLine2: "Una experiencia.",
      subtitle:
        "Desde 2012 ayudamos a los hombres de Leiria a sentirse bien en su piel. Aquí no hay prisa — hay ritual.",
      features: [
        {
          title: "En Leiria desde 2012",
          desc: "Abrimos en 2012 y seguimos con el mismo oficio: cortes y barbas hechos con el tiempo que piden.",
        },
        {
          title: "Equipo dedicado",
          desc: "Barberos centrados en degradado, corte clásico y barba. Cada uno con su estilo.",
        },
        {
          title: "Reserva en 1 minuto",
          desc: "Reserva online a través de Buk cuando quieras. Sin esperas al teléfono — solo tu hora reservada.",
        },
        {
          title: "Productos profesionales",
          desc: "Los productos que usamos en el sillón están a la venta. Llévate la experiencia a casa.",
        },
      ],
    },
    team: {
      eyebrow: "El equipo",
      title: "Los barberos de esta unidad.",
      subtitle: "Elige un profesional y reserva directamente. Cada barbero tiene su propio estilo y agenda.",
      viewAll: "Ver todos los barberos →",
      specialistIn: "Especialista en {speciality}.",
      defaultSpeciality: "corte y barba",
    },
    shop: {
      eyebrow: "Tienda",
      title: "Productos profesionales a la venta.",
      subtitle: "Los mismos productos que usamos en el salón. Pide por WhatsApp y recoge en la unidad o recíbelo en casa.",
      soldOut: "Agotado",
    },
    barbeirosPage: {
      eyebrow: "El equipo",
      title: "Nuestros barberos.",
      subtitle: "Elige tu barbero y reserva directamente online.",
      comingSoon: "Pronto nuestro equipo estará disponible aquí.",
    },
    barberDetail: {
      back: "Volver a los barberos",
      bookIntro: "Reserva directamente con {name} y elige el día y la hora que prefieras.",
      others: "Otros barberos",
    },
    contato: {
      eyebrow: "Contacto",
      title: "Cómo encontrarnos.",
      subtitleWithAddress: "Estamos en {address}. Reserva en línea o habla con nosotros directamente.",
      subtitleNoAddress: "Reserva en línea o habla con nosotros directamente.",
      address: "Dirección",
      phone: "Teléfono",
      whatsapp: "WhatsApp",
      social: "Social",
      notSet: "Por definir.",
      mapsLink: "Ver en Google Maps →",
      whatsappLink: "Hablar por WhatsApp →",
      hoursTitle: "Horario",
      closed: "Cerrado",
      days: {
        mon: "Lunes",
        tue: "Martes",
        wed: "Miércoles",
        thu: "Jueves",
        fri: "Viernes",
        sat: "Sábado",
        sun: "Domingo",
      },
      daysShort: { mon: "Lun", tue: "Mar", wed: "Mié", thu: "Jue", fri: "Vie", sat: "Sáb", sun: "Dom" },
    },
    nav: {
      services: "Servicios",
      team: "Equipo",
      contact: "Contacto",
      home: "Inicio",
    },
    unitPage: {
      pricesEyebrow: "Servicios y precios",
      pricesTitle: "Precios de este local.",
      pricesSubtitle: "Los mismos precios que ves al reservar en Buk.",
      groups: { cortes: "Cortes", combos: "Combos", barba: "Barba", outros: "Otros servicios" },
      whereEyebrow: "Dónde estamos",
      whereTitle: "Dirección, horario y contactos.",
      faqEyebrow: "Preguntas frecuentes",
      faqTitle: "Lo que nos preguntan.",
    },
    faq: {
      qBook: "¿Cómo reservo en {unit}?",
      aBook: "Online, en la página de Buk del local, con el botón «{cta}». Elige el servicio, el día y la hora.",
      qFade: "¿Cuánto cuesta un degradado en {unit}?",
      aFade: "El degradado cuesta {price}. Con barba tradicional, {combo}.",
      qBeard: "¿Cuánto cuesta la barba en {unit}?",
      aBeard: "Desde {price}.",
      qHours: "¿Cuál es el horario de {unit}?",
      aHours: "{hours}.",
      qWhere: "¿Dónde está {unit}?",
      aWhere: "En {address}.",
    },
    productDetail: {
      back: "Volver a los productos",
      share: "Compartir:",
      whatsappNote: "✂ Pedidos confirmados por WhatsApp. Recogida en la barbería o envío a domicilio.",
      otherProducts: "Otros productos",
      shareWhatsapp: "Compartir en WhatsApp",
      shareFacebook: "Compartir en Facebook",
      sharePinterest: "Compartir en Pinterest",
    },
    cart: {
      eyebrow: "Carrito",
      title: "Tu pedido",
      empty: "Tu carrito está vacío.",
      viewProducts: "Ver productos",
      remove: "Quitar",
      decrease: "Disminuir",
      increase: "Aumentar",
      each: "cada uno",
      summary: "Resumen",
      items: "Artículos",
      subtotal: "Subtotal",
      total: "Total",
      checkout: "Finalizar por WhatsApp",
      clearCart: "Vaciar carrito",
      confirmNote: "Confirmamos disponibilidad y el mejor método de recogida por WhatsApp.",
      whatsappNotConfigured: "WhatsApp no está configurado para esta unidad.",
    },
    productActions: {
      decrease: "Disminuir",
      increase: "Aumentar",
      addToCart: "Añadir al carrito",
      addedToCart: "Añadido al carrito",
      viewCart: "Ver carrito",
    },
    site: {
      home: {
        eyebrow: "Barbería en Leiria · desde 2012",
        title1: "Elige tu",
        title2: "barbería.",
        intro: "Dos casas en Leiria, el mismo ritual. Elige la tuya para ver precios, barberos y reservar en menos de un minuto.",
        bothOpen: "Las dos abiertas · hasta las {time}",
        oneOpen: "Unidad {n} abierta · hasta las {time}",
        allClosed: "Cerradas · abren {day} a las {time}",
        barbers: "{n} barberos",
        services: "{n} servicios",
        care: "Tratamientos",
        cutsBeard: "Cortes y barba",
        combosFrom: "Combos desde {price}",
        view: "Ver {name}",
        loyaltyTitle: "Cada corte suma puntos",
        loyaltyText: "Cuenta gratis = {n} pts de bienvenida. Cámbialos por cortes, descuentos y regalos.",
        loyaltyTextPlain: "Crea una cuenta gratis y cambia los puntos por cortes, descuentos y regalos.",
      },
      hero: {
        title1: "Tu corte.",
        title2: "Sin prisa.",
        withCare: "Degradado, corte a tijera, barba y tratamientos en {street}.",
        basic: "Degradado, corte clásico y barba en {street}.",
        book: "Reservas en menos de un minuto.",
        bookPoints: "Reservas en menos de un minuto y ganas puntos en cada visita.",
        primary: "Reservar ahora",
        secondary: "Ver precios",
        since: "desde",
        barber: "barbero",
        barbers: "barberos",
        cutFrom: "corte desde",
        combosFrom: "combos desde",
      },
      menu: {
        eyebrow: "Servicios",
        title: "Elige tu ritual",
        care: "Tratamientos",
        points: "+{n} puntos",
        note: "Toca un servicio para reservar en Buk.",
        notePoints: "Toca un servicio para reservar en Buk. Los puntos se suman a tu cuenta al terminar el servicio.",
      },
      team: {
        eyebrow: "Equipo",
        title: "Elige tu barbero",
        titleOne: "Tu barbero",
        swipe: "desliza",
        bookWith: "Reservar con {name}",
        role: "Barbero",
        profile: "Ver perfil de {name}",
      },
      loyalty: {
        badge: "Tarjeta de fidelidad",
        title: "Cada corte suma puntos",
        text: "Sin tarjeta de papel. Crea una cuenta gratis y cambia los puntos por cortes, descuentos y regalos de la casa.",
        signup: "Crear cuenta",
        instagram: "Seguir en Instagram",
        pts: "pts",
        calcTitle: "¿Cuánto falta para…?",
        calcHint: "Elige una recompensa.",
        calcStart: "Cuenta + Instagram = {n} pts.",
        calcStartSignup: "Cuenta = {n} pts.",
        calcStartNone: "Empiezas con 0 pts.",
        calcMissing: "Faltan {m} pts para {reward}.",
        calcReached: "Ya alcanza para {reward}.",
        more: "Cada servicio suma más.",
        cuts: "cortes",
        orCombo: "o corte + barba",
        cta: "Crear cuenta gratis · +{n} pts",
        ctaPlain: "Crear cuenta gratis",
        haveAccount: "¿Ya tienes cuenta?",
        signIn: "Iniciar sesión",
        myCard: "Ver mi tarjeta",
        earnTitle: "Cómo ganar puntos",
        rewardsTitle: "Recompensas",
        rewardsEmpty: "Recompensas en preparación.",
      },
      ranking: {
        eyebrow: "Of Brothers Club",
        title: "Ranking de {month}",
        text: "Quien más visite la barbería este mes se lleva la corona 👑. Empieza de nuevo el día 1.",
        emptyTitle: "Todavía nadie este mes",
        emptyText: "Tu próxima visita puede ponerte en lo más alto.",
        full: "Ver ranking completo",
        join: "Crear tarjeta y participar",
        lastCrown: "Corona de {month}",
        privacy: "Solo aparece quien elige participar, con el nombre abreviado. Nadie ve las visitas de los demás.",
        podium: "Podio de {month}",
      },
      shop: {
        eyebrow: "Tienda",
        title: "Llévatelo a casa",
        text: "Los productos que usamos en el sillón. Pide por WhatsApp y recoge en la unidad.",
        textPoints: "Los productos que usamos en el sillón. También puedes cambiarlos por puntos.",
        orPoints: "o {n} pts",
      },
      gallery: {
        title: "Trabajos",
        alt: "Trabajo {n} de {unit}",
      },
      reviews: {
        eyebrow: "Reseñas en Google",
        title: "Lo que dicen los clientes",
        count: "{n} reseñas",
        stars: "{n} de 5 estrellas",
        source: "Reseñas de Google Maps, de la más reciente a la más antigua.",
        unitLink: "Ver las reseñas de {unit} en Google",
        write: "Escribir una reseña",
        writeLabel: "Escribir una reseña de {unit} en Google",
      },
      visit: {
        title: "Visítanos",
        today: "hoy",
        directions: "Cómo llegar",
        map: "Mapa de {unit}",
        showMap: "Ver mapa",
        mapNote: "El mapa se carga desde Google Maps.",
        call: "Llamar",
        closed: "Cerrado",
      },
      faq: {
        title: "Preguntas",
        qRedeem: "¿Cómo canjeo mis puntos?",
        aRedeem: "En tu tarjeta, en Mi cuenta. Eliges la recompensa, se descuentan los puntos y recibes un código para enseñar en el mostrador.",
        qWhen: "¿Cuándo recibo los puntos de un servicio?",
        aWhen: "Al terminar el servicio. Enseñas el QR de tu tarjeta y el barbero suma los puntos en el momento.",
        qOther: "¿Tenéis otra unidad?",
        aOther: "Sí. {name} está en {address}.",
      },
      footer: {
        loyalty: "Tarjeta de fidelidad",
        madeIn: "Hecho con tijera en Leiria",
      },
      bar: {
        book: "Reservar en Buk",
        whatsapp: "Hablar por WhatsApp",
      },
    },
    cookieBanner: {
      message: "Usamos cookies y análisis de tráfico para mejorar la experiencia.",
      policyLink: "Política de privacidad",
      reject: "Rechazar",
      accept: "Aceptar todo",
      dialogLabel: "Consentimiento de cookies",
    },
  },
  de: {
    header: {
      unitLabel: "Filiale",
      bookNow: "Jetzt buchen",
      bookShort: "Buchen",
      cart: "Warenkorb",
      language: "Sprache",
      loyalty: "Treuekarte",
      allUnits: "Alle Filialen",
    },
    hero: {
      leadingLine: "Barbershop in Leiria",
      tagline1: "Schnitte, die bleiben.",
      tagline2: "Stil, der hält.",
      openUntil: "Jetzt geöffnet · schließt um {time} Uhr",
      opensToday: "Geschlossen · öffnet heute um {time} Uhr",
      opensOn: "Geschlossen · öffnet {day} um {time} Uhr",
      viewProducts: "Produkte ansehen",
      bookWith: "Mit {name} buchen",
      subtext: "{years}+ Jahre Handwerk. Haarschnitt, Fade und Bart, mit Online-Buchung.",
    },
    cta: {
      book: "Termin buchen",
      points: "Meine Punkte",
      getPoints: "Punkte sammeln",
    },
    footer: {
      since: "Barbearia Of Brothers · Seit 2012",
      unitLabel: "Filiale",
      navigate: "Navigation",
      home: "Startseite",
      social: "Social Media",
      rights: "© {year} Barbearia Of Brothers. Alle Rechte vorbehalten.",
      privacy: "Datenschutz",
      terms: "AGB",
      madeIn: "Gemacht mit ✂ in Leiria",
    },
    home: {
      tagline: "Seit 2012",
      title: "Wähle deine Filiale.",
      subtitle:
        "Buche online, lerne das Team kennen und entdecke die Produkte in der für dich passendsten Filiale.",
      noUnitsTitle: "Keine aktive Filiale",
      noUnitsDesc:
        "Es sind noch keine öffentlichen Filialen verfügbar. Melde dich im Admin-Bereich an, um eine Filiale zu aktivieren oder zu erstellen.",
    },
    homeLanding: {
      h1: "Barbershop in Leiria seit 2012",
      intro:
        "Of Brothers ist ein Barbershop in Leiria mit zwei Standorten. Fade, klassischer Schnitt und Bart, mit Online-Buchung in weniger als einer Minute.",
      chooseUnit: "Wählen Sie Ihren Standort",
      chooseUnitSubtitle:
        "Wir haben zwei Standorte in Leiria. Wählen Sie den nächstgelegenen, um zu buchen, das Team kennenzulernen und Produkte zu sehen.",
      servicesEyebrow: "Leistungen",
      servicesTitle: "Was wir machen.",
      servicesSubtitle:
        "Vom klassischen Schnitt bis zum modernen Fade — mit der Zeit, die jedes Detail verdient.",
      services: [
        "Fade",
        "Klassischer Schnitt",
        "Bart",
        "Bartpflege",
        "Augenbrauen",
        "Kombis",
      ],
      fromPrice: "ab {price}",
      allServices: "Alle Leistungen und Preise →",
      unitsEyebrow: "Wo Sie uns finden",
      unitsTitle: "Unsere Standorte in Leiria.",
      unitsSubtitle: "Adressen, Öffnungszeiten und Kontakte beider Standorte.",
      viewUnit: "Standort ansehen",
      viewTeam: "Team ansehen",
      viewContact: "Kontakt",
      hoursTitle: "Öffnungszeiten",
    },
    marquee: [
      "FADE",
      "KLASSISCHER SCHNITT",
      "BART",
      "BARTPFLEGE",
      "AUGENBRAUEN",
      "KOMBIS",
    ],
    stats: {
      years: "Jahre geöffnet",
    },
    whyUs: {
      eyebrow: "Warum wir",
      titleLine1: "Mehr als ein Haarschnitt.",
      titleLine2: "Ein Erlebnis.",
      subtitle:
        "Seit 2012 helfen wir den Männern von Leiria, sich in ihrer Haut wohlzufühlen. Hier gibt es keine Eile — nur Ritual.",
      features: [
        {
          title: "Seit 2012 in Leiria",
          desc: "Seit 2012 geöffnet und unserem Handwerk treu: Schnitte und Bärte mit der Zeit, die sie brauchen.",
        },
        {
          title: "Engagiertes Team",
          desc: "Barbiere mit Fokus auf Fade, klassischen Schnitt und Bart. Jeder mit eigenem Stil.",
        },
        {
          title: "Buchung in 1 Minute",
          desc: "Buchen Sie online über Buk, wann immer Sie möchten. Kein Warten am Telefon — nur Ihr reservierter Termin.",
        },
        {
          title: "Professionelle Produkte",
          desc: "Die Produkte, die wir im Stuhl verwenden, sind erhältlich. Nehmen Sie das Erlebnis mit nach Hause.",
        },
      ],
    },
    team: {
      eyebrow: "Das Team",
      title: "Die Barbiere dieser Filiale.",
      subtitle: "Wähle einen Profi und buche direkt. Jeder Barbier hat seinen eigenen Stil und Terminplan.",
      viewAll: "Alle Barbiere ansehen →",
      specialistIn: "Spezialist für {speciality}.",
      defaultSpeciality: "Haarschnitt und Bart",
    },
    shop: {
      eyebrow: "Shop",
      title: "Professionelle Produkte im Verkauf.",
      subtitle: "Dieselben Produkte, die wir im Salon verwenden. Bestelle per WhatsApp und hole sie in der Filiale ab oder lass sie liefern.",
      soldOut: "Ausverkauft",
    },
    barbeirosPage: {
      eyebrow: "Das Team",
      title: "Unsere Barbiere.",
      subtitle: "Wählen Sie Ihren Barbier und buchen Sie direkt online.",
      comingSoon: "Unser Team wird hier bald verfügbar sein.",
    },
    barberDetail: {
      back: "Zurück zu den Barbieren",
      bookIntro: "Buche direkt bei {name} und wähle den Tag und die Uhrzeit, die dir passen.",
      others: "Weitere Barbiere",
    },
    contato: {
      eyebrow: "Kontakt",
      title: "So findest du uns.",
      subtitleWithAddress: "Wir sind in {address}. Buche online oder sprich direkt mit uns.",
      subtitleNoAddress: "Buche online oder sprich direkt mit uns.",
      address: "Adresse",
      phone: "Telefon",
      whatsapp: "WhatsApp",
      social: "Social Media",
      notSet: "Noch festzulegen.",
      mapsLink: "Auf Google Maps ansehen →",
      whatsappLink: "Auf WhatsApp schreiben →",
      hoursTitle: "Öffnungszeiten",
      closed: "Geschlossen",
      days: {
        mon: "Montag",
        tue: "Dienstag",
        wed: "Mittwoch",
        thu: "Donnerstag",
        fri: "Freitag",
        sat: "Samstag",
        sun: "Sonntag",
      },
      daysShort: { mon: "Mo", tue: "Di", wed: "Mi", thu: "Do", fri: "Fr", sat: "Sa", sun: "So" },
    },
    nav: {
      services: "Leistungen",
      team: "Team",
      contact: "Kontakt",
      home: "Start",
    },
    unitPage: {
      pricesEyebrow: "Leistungen und Preise",
      pricesTitle: "Preisliste dieser Filiale.",
      pricesSubtitle: "Dieselben Preise wie bei der Buchung auf Buk.",
      groups: { cortes: "Haarschnitte", combos: "Kombis", barba: "Bart", outros: "Weitere Leistungen" },
      whereEyebrow: "Wo wir sind",
      whereTitle: "Adresse, Öffnungszeiten und Kontakt.",
      faqEyebrow: "Häufige Fragen",
      faqTitle: "Was man uns fragt.",
    },
    faq: {
      qBook: "Wie buche ich bei {unit}?",
      aBook: "Online über die Buk-Seite der Filiale, mit dem Button „{cta}“. Wählen Sie Leistung, Tag und Uhrzeit.",
      qFade: "Was kostet ein Fade bei {unit}?",
      aFade: "Ein Fade kostet {price}. Mit klassischem Bart {combo}.",
      qBeard: "Was kostet der Bart bei {unit}?",
      aBeard: "Ab {price}.",
      qHours: "Wann hat {unit} geöffnet?",
      aHours: "{hours}.",
      qWhere: "Wo ist {unit}?",
      aWhere: "Adresse: {address}.",
    },
    productDetail: {
      back: "Zurück zu den Produkten",
      share: "Teilen:",
      whatsappNote: "✂ Bestellungen werden per WhatsApp bestätigt. Abholung im Salon oder Lieferung nach Hause.",
      otherProducts: "Weitere Produkte",
      shareWhatsapp: "Auf WhatsApp teilen",
      shareFacebook: "Auf Facebook teilen",
      sharePinterest: "Auf Pinterest teilen",
    },
    cart: {
      eyebrow: "Warenkorb",
      title: "Deine Bestellung",
      empty: "Dein Warenkorb ist leer.",
      viewProducts: "Produkte ansehen",
      remove: "Entfernen",
      decrease: "Verringern",
      increase: "Erhöhen",
      each: "je",
      summary: "Zusammenfassung",
      items: "Artikel",
      subtotal: "Zwischensumme",
      total: "Gesamt",
      checkout: "Über WhatsApp abschließen",
      clearCart: "Warenkorb leeren",
      confirmNote: "Wir bestätigen Verfügbarkeit und die beste Abholmethode per WhatsApp.",
      whatsappNotConfigured: "WhatsApp ist für diese Filiale nicht konfiguriert.",
    },
    productActions: {
      decrease: "Verringern",
      increase: "Erhöhen",
      addToCart: "In den Warenkorb",
      addedToCart: "Zum Warenkorb hinzugefügt",
      viewCart: "Warenkorb ansehen",
    },
    site: {
      home: {
        eyebrow: "Barbershop in Leiria · seit 2012",
        title1: "Wähle deinen",
        title2: "Barbershop.",
        intro: "Zwei Läden in Leiria, dasselbe Ritual. Wähle deinen und sieh Preise, Barbiere und buche in unter einer Minute.",
        bothOpen: "Beide geöffnet · bis {time}",
        oneOpen: "Standort {n} geöffnet · bis {time}",
        allClosed: "Geschlossen · öffnen {day} um {time}",
        barbers: "{n} Barbiere",
        services: "{n} Leistungen",
        care: "Pflege",
        cutsBeard: "Schnitte und Bart",
        combosFrom: "Kombis ab {price}",
        view: "{name} ansehen",
        loyaltyTitle: "Jeder Schnitt bringt Punkte",
        loyaltyText: "Kostenloses Konto = {n} Willkommenspunkte. Tausche sie gegen Schnitte, Rabatte und Geschenke.",
        loyaltyTextPlain: "Erstelle ein kostenloses Konto und tausche Punkte gegen Schnitte, Rabatte und Geschenke.",
      },
      hero: {
        title1: "Dein Schnitt.",
        title2: "Ohne Eile.",
        withCare: "Fade, Scherenschnitt, Bart und Pflege in der {street}.",
        basic: "Fade, klassischer Schnitt und Bart in der {street}.",
        book: "Du buchst in unter einer Minute.",
        bookPoints: "Du buchst in unter einer Minute und sammelst bei jedem Besuch Punkte.",
        primary: "Jetzt buchen",
        secondary: "Preise ansehen",
        since: "seit",
        barber: "Barbier",
        barbers: "Barbiere",
        cutFrom: "Schnitt ab",
        combosFrom: "Kombis ab",
      },
      menu: {
        eyebrow: "Leistungen",
        title: "Wähle dein Ritual",
        care: "Pflege",
        points: "+{n} Punkte",
        note: "Tippe auf eine Leistung, um bei Buk zu buchen.",
        notePoints: "Tippe auf eine Leistung, um bei Buk zu buchen. Die Punkte werden nach dem Termin gutgeschrieben.",
      },
      team: {
        eyebrow: "Team",
        title: "Wähle deinen Barbier",
        titleOne: "Dein Barbier",
        swipe: "wischen",
        bookWith: "Bei {name} buchen",
        role: "Barbier",
        profile: "Profil von {name} ansehen",
      },
      loyalty: {
        badge: "Treuekarte",
        title: "Jeder Schnitt bringt Punkte",
        text: "Keine Papierkarte. Erstelle ein kostenloses Konto und tausche Punkte gegen Schnitte, Rabatte und Geschenke.",
        signup: "Konto erstellen",
        instagram: "Auf Instagram folgen",
        pts: "Pkt.",
        calcTitle: "Wie weit bis …?",
        calcHint: "Wähle eine Prämie.",
        calcStart: "Konto + Instagram = {n} Pkt.",
        calcStartSignup: "Konto = {n} Pkt.",
        calcStartNone: "Du startest mit 0 Pkt.",
        calcMissing: "Noch {m} Pkt. bis {reward}.",
        calcReached: "Reicht schon für {reward}.",
        more: "Jede Leistung bringt mehr.",
        cuts: "Schnitte",
        orCombo: "oder Schnitt + Bart",
        cta: "Kostenloses Konto · +{n} Pkt.",
        ctaPlain: "Kostenloses Konto erstellen",
        haveAccount: "Schon ein Konto?",
        signIn: "Anmelden",
        myCard: "Meine Karte ansehen",
        earnTitle: "So sammelst du Punkte",
        rewardsTitle: "Prämien",
        rewardsEmpty: "Prämien in Vorbereitung.",
      },
      ranking: {
        eyebrow: "Of Brothers Club",
        title: "Rangliste {month}",
        text: "Wer diesen Monat am häufigsten kommt, gewinnt die Krone 👑. Am 1. geht es von vorn los.",
        emptyTitle: "Diesen Monat noch niemand",
        emptyText: "Dein nächster Besuch kann dich an die Spitze bringen.",
        full: "Ganze Rangliste ansehen",
        join: "Karte erstellen und mitmachen",
        lastCrown: "Krone {month}",
        privacy: "Nur wer mitmachen will, erscheint – mit abgekürztem Namen. Niemand sieht die Besuche der anderen.",
        podium: "Podium {month}",
      },
      shop: {
        eyebrow: "Shop",
        title: "Nimm es mit nach Hause",
        text: "Die Produkte, die wir am Stuhl verwenden. Bestelle per WhatsApp und hole im Laden ab.",
        textPoints: "Die Produkte, die wir am Stuhl verwenden. Du bekommst sie auch gegen Punkte.",
        orPoints: "oder {n} Pkt.",
      },
      gallery: {
        title: "Arbeiten",
        alt: "Arbeit {n} von {unit}",
      },
      reviews: {
        eyebrow: "Google-Bewertungen",
        title: "Das sagen unsere Kunden",
        count: "{n} Bewertungen",
        stars: "{n} von 5 Sternen",
        source: "Bewertungen aus Google Maps, die neuesten zuerst.",
        unitLink: "Bewertungen von {unit} auf Google ansehen",
        write: "Bewertung schreiben",
        writeLabel: "{unit} auf Google bewerten",
      },
      visit: {
        title: "Besuch uns",
        today: "heute",
        directions: "Route",
        map: "Karte von {unit}",
        showMap: "Karte anzeigen",
        mapNote: "Die Karte wird von Google Maps geladen.",
        call: "Anrufen",
        closed: "Geschlossen",
      },
      faq: {
        title: "Fragen",
        qRedeem: "Wie löse ich meine Punkte ein?",
        aRedeem: "Auf deiner Karte unter Mein Konto. Du wählst die Prämie, die Punkte werden abgezogen und du bekommst einen Code für die Theke.",
        qWhen: "Wann bekomme ich die Punkte für eine Leistung?",
        aWhen: "Am Ende des Termins. Du zeigst den QR-Code deiner Karte und der Barbier schreibt die Punkte sofort gut.",
        qOther: "Habt ihr einen weiteren Standort?",
        aOther: "Ja. {name} ist in der {address}.",
      },
      footer: {
        loyalty: "Treuekarte",
        madeIn: "Mit der Schere gemacht in Leiria",
      },
      bar: {
        book: "Bei Buk buchen",
        whatsapp: "Per WhatsApp schreiben",
      },
    },
    cookieBanner: {
      message: "Wir verwenden Cookies und Traffic-Analyse, um die Erfahrung zu verbessern.",
      policyLink: "Datenschutzrichtlinie",
      reject: "Ablehnen",
      accept: "Alle akzeptieren",
      dialogLabel: "Cookie-Zustimmung",
    },
  },
};
