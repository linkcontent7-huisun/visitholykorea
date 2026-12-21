import type { Language } from '@/shared/i18n/dictionary';
import { EXTRA_QUIZZES } from './holy-quiz-extra';
import { FUN_QUIZZES } from './holy-quiz-fun';
import { LEARN_A } from './holy-quiz-learn-a';
import { LEARN_B } from './holy-quiz-learn-b';
import { LEVEL_OF, SOURCES_OF } from './holy-quiz-levels';

/** 6개 언어(ko·en·es·fr·pt·it) 모두 필수 — 하나라도 빠지면 형 검사에서 막힌다(2026-12-11). */
export type QuizText = Record<Language, string>;

/** 정답 위치 — 보기는 늘 4개다. */
export type AnswerIndex = 0 | 1 | 2 | 3;

/** 난이도 1~4 — 1 새내기 · 2 순례자 · 3 길벗 · 4 이야기꾼. 적응형 퀴즈가 이 값으로 문제를 고른다. */
export type QuizLevel = 1 | 2 | 3 | 4;

/** 사실을 확인한 근거 쪽 — 공식 누리집 주소(화면에는 풀이 아래 「출처」로 보인다). */
export interface QuizSource {
  name: string;
  url: string;
}

export interface HolyQuiz {
  id: string;
  /** 난이도(1~4). 모든 문항에 있다 — 기존 100문항은 아래 LEVEL_OF 로 붙인다. */
  level?: QuizLevel;
  /** 사실 확인에 쓴 공식 출처. 새로 만든 문항은 반드시 있고, 기존 문항은 확인한 것부터 채운다. */
  sources?: QuizSource[];
  question: QuizText;
  choices: QuizText[];
  /** 정답 위치(0부터) */
  answer: AnswerIndex;
  hint: QuizText;
  /** 풀고 나서 보여 주는 해설 */
  explanation: QuizText;
}

export function pickText(text: QuizText, language: Language): string {
  return text[language];
}

/**
 * 「성지순례 퀴즈」 1~10번 — github.com/linkcontent7-huisun/E1-2 의 data.py 를 옮겼다.
 * 정답과 해설은 docs/40-knowledge (박해 사건·주요 순교자·시성과 시복 문서)와 대조해 확인했다(2026-10-29).
 * 해설 문장은 그 문서에 적힌 내용만 쓴다 — 여기서 지어내는 값은 없다.
 */
const CORE_QUIZZES: HolyQuiz[] = [
  {
    id: 'yi-seung-hun',
    question: {
      ko: '1784년 이승훈이 북경에서 한 일로, 한국 천주교회 창설의 계기가 된 것은?',
      en: 'In 1784, what did Yi Seung-hun do in Beijing that began the Catholic Church in Korea?',
      es: 'En 1784, ¿qué hizo Yi Seung-hun en Pekín que dio origen a la Iglesia católica en Corea?',
      fr: 'En 1784, qu’a fait Yi Seung-hun à Pékin, à l’origine de l’Église catholique en Corée ?',
      pt: 'Em 1784, o que Yi Seung-hun fez em Pequim que deu origem à Igreja Católica na Coreia?',
      it: 'Nel 1784, che cosa fece Yi Seung-hun a Pechino, dando origine alla Chiesa cattolica in Corea?',
    },
    choices: [
      {
        ko: '사제 서품을 받았다',
        en: 'He was ordained a priest',
        es: 'Fue ordenado sacerdote',
        fr: 'Il a été ordonné prêtre',
        pt: 'Foi ordenado padre',
        it: 'Fu ordinato sacerdote',
      },
      {
        ko: '세례를 받았다',
        en: 'He was baptized',
        es: 'Fue bautizado',
        fr: 'Il a été baptisé',
        pt: 'Foi batizado',
        it: 'Fu battezzato',
      },
      {
        ko: '시성식을 집전했다',
        en: 'He presided at a canonization',
        es: 'Presidió una canonización',
        fr: 'Il a présidé une canonisation',
        pt: 'Presidiu uma canonização',
        it: 'Presiedette una canonizzazione',
      },
      {
        ko: '교구장에 임명되었다',
        en: 'He was appointed a bishop',
        es: 'Fue nombrado obispo',
        fr: 'Il a été nommé évêque',
        pt: 'Foi nomeado bispo',
        it: 'Fu nominato vescovo',
      },
    ],
    answer: 1,
    hint: {
      ko: '한국 천주교회는 사제의 파견이 아니라, 입교 의식을 받은 한 사람에서 시작되었습니다.',
      en: 'The Church in Korea began not with a priest sent from abroad, but with one man who received the rite of entry.',
      es: 'La Iglesia en Corea no nació con un sacerdote enviado desde fuera, sino con un hombre que recibió el rito de iniciación.',
      fr: 'L’Église en Corée n’est pas née d’un prêtre envoyé de l’étranger, mais d’un homme qui a reçu le rite d’entrée dans l’Église.',
      pt: 'A Igreja na Coreia não começou com um padre enviado do exterior, mas com um homem que recebeu o rito de entrada na Igreja.',
      it: 'La Chiesa in Corea non nacque da un sacerdote inviato dall’estero, ma da un uomo che ricevette il rito d’ingresso nella Chiesa.',
    },
    explanation: {
      ko: '1784년 이승훈이 북경에서 세례를 받고 돌아온 것이 한국 천주교회의 시작입니다.',
      en: 'The Korean Church began when Yi Seung-hun was baptized in Beijing in 1784 and returned home.',
      es: 'La Iglesia coreana comenzó cuando Yi Seung-hun fue bautizado en Pekín en 1784 y regresó a su tierra.',
      fr: 'L’Église coréenne a commencé lorsque Yi Seung-hun, baptisé à Pékin en 1784, est rentré dans son pays.',
      pt: 'A Igreja coreana começou quando Yi Seung-hun foi batizado em Pequim em 1784 e voltou para sua terra.',
      it: 'La Chiesa coreana ebbe inizio quando Yi Seung-hun, battezzato a Pechino nel 1784, tornò in patria.',
    },
  },
  {
    id: 'first-priest',
    question: {
      ko: '한국인 최초의 가톨릭 사제는?',
      en: 'Who was the first Korean Catholic priest?',
      es: '¿Quién fue el primer sacerdote católico coreano?',
      fr: 'Qui fut le premier prêtre catholique coréen ?',
      pt: 'Quem foi o primeiro padre católico coreano?',
      it: 'Chi fu il primo sacerdote cattolico coreano?',
    },
    choices: [
      {
        ko: '정하상 바오로',
        en: 'Paul Chong Ha-sang',
        es: 'Pablo Chong Ha-sang',
        fr: 'Paul Chong Ha-sang',
        pt: 'Paulo Chong Ha-sang',
        it: 'Paolo Chong Ha-sang',
      },
      {
        ko: '이승훈 베드로',
        en: 'Peter Yi Seung-hun',
        es: 'Pedro Yi Seung-hun',
        fr: 'Pierre Yi Seung-hun',
        pt: 'Pedro Yi Seung-hun',
        it: 'Pietro Yi Seung-hun',
      },
      {
        ko: '김대건 안드레아',
        en: 'Andrew Kim Taegon',
        es: 'Andrés Kim Taegon',
        fr: 'André Kim Taegon',
        pt: 'André Kim Taegon',
        it: 'Andrea Kim Taegon',
      },
      {
        ko: '윤지충 바오로',
        en: 'Paul Yun Ji-chung',
        es: 'Pablo Yun Ji-chung',
        fr: 'Paul Yun Ji-chung',
        pt: 'Paulo Yun Ji-chung',
        it: 'Paolo Yun Ji-chung',
      },
    ],
    answer: 2,
    hint: {
      ko: '세례명은 안드레아이고, 1984년 103위 성인에 포함되었습니다.',
      en: 'His baptismal name is Andrew, and he was among the 103 saints canonized in 1984.',
      es: 'Su nombre de bautismo es Andrés, y fue uno de los 103 santos canonizados en 1984.',
      fr: 'Son nom de baptême est André, et il fait partie des 103 saints canonisés en 1984.',
      pt: 'Seu nome de batismo é André, e ele está entre os 103 santos canonizados em 1984.',
      it: 'Il suo nome di battesimo è Andrea, ed è tra i 103 santi canonizzati nel 1984.',
    },
    explanation: {
      ko: '김대건 안드레아는 한국인 최초의 사제이며, 1984년 103위 성인 중 한 분으로 시성되었습니다.',
      en: 'Andrew Kim Taegon was the first Korean priest and was canonized in 1984 among the 103 saints.',
      es: 'Andrés Kim Taegon fue el primer sacerdote coreano y fue canonizado en 1984 junto con los 103 santos.',
      fr: 'André Kim Taegon fut le premier prêtre coréen ; il a été canonisé en 1984 parmi les 103 saints.',
      pt: 'André Kim Taegon foi o primeiro padre coreano e foi canonizado em 1984 entre os 103 santos.',
      it: 'Andrea Kim Taegon fu il primo sacerdote coreano e fu canonizzato nel 1984 tra i 103 santi.',
    },
  },
  {
    id: 'saenamteo',
    question: {
      ko: '김대건 신부가 1846년 병오박해 때 순교한 곳은?',
      en: 'Where was Fr. Andrew Kim martyred during the Byeong-o Persecution of 1846?',
      es: '¿Dónde fue martirizado el P. Andrés Kim durante la persecución Byeong-o de 1846?',
      fr: 'Où le P. André Kim a-t-il été martyrisé pendant la persécution Byeong-o de 1846 ?',
      pt: 'Onde o Pe. André Kim foi martirizado durante a perseguição Byeong-o de 1846?',
      it: 'Dove fu martirizzato padre Andrea Kim durante la persecuzione Byeong-o del 1846?',
    },
    choices: [
      {
        ko: '새남터',
        en: 'Saenamteo',
        es: 'Saenamteo',
        fr: 'Saenamteo',
        pt: 'Saenamteo',
        it: 'Saenamteo',
      },
      {
        ko: '절두산',
        en: 'Jeoldusan',
        es: 'Jeoldusan',
        fr: 'Jeoldusan',
        pt: 'Jeoldusan',
        it: 'Jeoldusan',
      },
      {
        ko: '해미읍성',
        en: 'Haemi Fortress',
        es: 'Fortaleza de Haemi',
        fr: 'Forteresse de Haemi',
        pt: 'Fortaleza de Haemi',
        it: 'Fortezza di Haemi',
      },
      {
        ko: '갈매못',
        en: 'Galmaemot',
        es: 'Galmaemot',
        fr: 'Galmaemot',
        pt: 'Galmaemot',
        it: 'Galmaemot',
      },
    ],
    answer: 0,
    hint: {
      ko: '한강변에 있는 순교 성지입니다.',
      en: 'It is a martyrs’ shrine on the Han River.',
      es: 'Es un santuario de mártires a orillas del río Han.',
      fr: 'C’est un sanctuaire des martyrs au bord du fleuve Han.',
      pt: 'É um santuário dos mártires às margens do rio Han.',
      it: 'È un santuario dei martiri sulle rive del fiume Han.',
    },
    explanation: {
      ko: '김대건 신부는 한강 새남터에서 군문효수형으로 순교했습니다. 그때 25세였고, 사제가 된 지 1년 남짓 된 때였습니다.',
      en: 'Fr. Kim was martyred at Saenamteo on the Han River. He was 25, and only a little over a year into his priesthood.',
      es: 'El P. Kim fue martirizado en Saenamteo, a orillas del río Han. Tenía 25 años y llevaba poco más de un año de sacerdocio.',
      fr: 'Le P. Kim a été martyrisé à Saenamteo, au bord du fleuve Han. Il avait 25 ans et était prêtre depuis un peu plus d’un an.',
      pt: 'O Pe. Kim foi martirizado em Saenamteo, às margens do rio Han. Tinha 25 anos e era padre havia pouco mais de um ano.',
      it: 'Padre Kim fu martirizzato a Saenamteo, sulle rive del fiume Han. Aveva 25 anni ed era sacerdote da poco più di un anno.',
    },
  },
  {
    id: 'raphael-ship',
    question: {
      ko: '1845년 사제 서품을 받은 김대건이 상하이를 떠나 조선으로 향할 때 탄 작은 목선의 이름은?',
      en: 'After his ordination in 1845, Andrew Kim sailed from Shanghai to Joseon in a small wooden boat. What was it called?',
      es: 'Tras su ordenación en 1845, Andrés Kim zarpó de Shanghái hacia Joseon en una pequeña barca de madera. ¿Cómo se llamaba?',
      fr: 'Après son ordination en 1845, André Kim a quitté Shanghai pour Joseon sur une petite barque en bois. Comment s’appelait-elle ?',
      pt: 'Depois de ser ordenado em 1845, André Kim partiu de Xangai para Joseon num pequeno barco de madeira. Como ele se chamava?',
      it: 'Dopo l’ordinazione nel 1845, Andrea Kim salpò da Shanghai verso Joseon su una piccola barca di legno. Come si chiamava?',
    },
    choices: [
      {
        ko: '미카엘호',
        en: 'The Michael',
        es: 'El Miguel',
        fr: 'Le Michel',
        pt: 'O Miguel',
        it: 'Il Michele',
      },
      {
        ko: '가브리엘호',
        en: 'The Gabriel',
        es: 'El Gabriel',
        fr: 'Le Gabriel',
        pt: 'O Gabriel',
        it: 'Il Gabriele',
      },
      {
        ko: '라파엘호',
        en: 'The Raphael',
        es: 'El Rafael',
        fr: 'Le Raphaël',
        pt: 'O Rafael',
        it: 'Il Raffaele',
      },
      {
        ko: '산타마리아호',
        en: 'The Santa Maria',
        es: 'La Santa María',
        fr: 'La Santa María',
        pt: 'O Santa Maria',
        it: 'La Santa Maria',
      },
    ],
    answer: 2,
    hint: {
      ko: '병자를 고쳐 주는 대천사의 이름을 딴 배입니다.',
      en: 'It was named after the archangel who heals the sick.',
      es: 'Llevaba el nombre del arcángel que sana a los enfermos.',
      fr: 'Elle portait le nom de l’archange qui guérit les malades.',
      pt: 'Tinha o nome do arcanjo que cura os doentes.',
      it: 'Portava il nome dell’arcangelo che guarisce i malati.',
    },
    explanation: {
      ko: '1845년 8월 31일 라파엘호로 상하이를 떠났고, 폭풍을 만나 제주도에 닿았다가 10월 12일 강경 부근 황산포에 도착했습니다.',
      en: 'The Raphael left Shanghai on 31 August 1845, was blown to Jeju by a storm, and finally landed near Ganggyeong on 12 October.',
      es: 'El Rafael salió de Shanghái el 31 de agosto de 1845, una tormenta lo desvió hasta Jeju y finalmente llegó cerca de Ganggyeong el 12 de octubre.',
      fr: 'Le Raphaël quitta Shanghai le 31 août 1845, fut poussé jusqu’à Jeju par une tempête et accosta finalement près de Ganggyeong le 12 octobre.',
      pt: 'O Rafael deixou Xangai em 31 de agosto de 1845, foi levado por uma tempestade até Jeju e finalmente chegou perto de Ganggyeong em 12 de outubro.',
      it: 'Il Raffaele lasciò Shanghai il 31 agosto 1845, fu spinto da una tempesta fino a Jeju e infine approdò vicino a Ganggyeong il 12 ottobre.',
    },
  },
  {
    id: 'jinsan',
    question: {
      ko: '1791년 신해박해(진산사건)의 발단이 된 문제는?',
      en: 'What issue sparked the Sinhae Persecution of 1791 (the Jinsan Incident)?',
      es: '¿Qué cuestión desencadenó la persecución Sinhae de 1791 (el incidente de Jinsan)?',
      fr: 'Quelle question a déclenché la persécution Sinhae de 1791 (l’incident de Jinsan) ?',
      pt: 'Que questão desencadeou a perseguição Sinhae de 1791 (o incidente de Jinsan)?',
      it: 'Quale questione fece scoppiare la persecuzione Sinhae del 1791 (l’incidente di Jinsan)?',
    },
    choices: [
      {
        ko: '세금 제도',
        en: 'The tax system',
        es: 'El sistema de impuestos',
        fr: 'Le système fiscal',
        pt: 'O sistema de impostos',
        it: 'Il sistema fiscale',
      },
      {
        ko: '과거 시험',
        en: 'The civil service exam',
        es: 'El examen para funcionarios',
        fr: 'L’examen des fonctionnaires',
        pt: 'O exame para funcionários públicos',
        it: 'L’esame per funzionari',
      },
      {
        ko: '군역 면제',
        en: 'Exemption from military service',
        es: 'La exención del servicio militar',
        fr: 'L’exemption du service militaire',
        pt: 'A isenção do serviço militar',
        it: 'L’esenzione dal servizio militare',
      },
      {
        ko: '조상 제사 문제',
        en: 'The question of ancestral rites',
        es: 'La cuestión de los ritos a los antepasados',
        fr: 'La question des rites aux ancêtres',
        pt: 'A questão dos ritos aos antepassados',
        it: 'La questione dei riti agli antenati',
      },
    ],
    answer: 3,
    hint: {
      ko: '돌아가신 분의 신주(위패)와 관련된 의례 문제였습니다.',
      en: 'It was about rites concerning the memorial tablet of the deceased.',
      es: 'Se trataba de los ritos relacionados con la tablilla conmemorativa del difunto.',
      fr: 'Il s’agissait des rites liés à la tablette commémorative du défunt.',
      pt: 'Tratava-se dos ritos ligados à tábua memorial do falecido.',
      it: 'Riguardava i riti legati alla tavoletta commemorativa del defunto.',
    },
    explanation: {
      ko: '조상 제사를 우상숭배로 보고 신주를 부정하는 교리가 효와 가문 질서를 중시하던 조선 사회와 정면으로 부딪혔습니다.',
      en: 'Catholic teaching rejected ancestral rites as idolatry and denied the memorial tablet, which clashed head-on with Joseon’s order built on filial piety.',
      es: 'La enseñanza católica de entonces rechazaba los ritos a los antepasados como idolatría y negaba la tablilla conmemorativa, lo que chocó de frente con el orden de Joseon basado en la piedad filial.',
      fr: 'L’enseignement catholique de l’époque rejetait les rites aux ancêtres comme idolâtrie et refusait la tablette commémorative, ce qui heurta de front l’ordre de Joseon fondé sur la piété filiale.',
      pt: 'O ensino católico da época rejeitava os ritos aos antepassados como idolatria e negava a tábua memorial, o que se chocou de frente com a ordem de Joseon baseada na piedade filial.',
      it: 'L’insegnamento cattolico di allora respingeva i riti agli antenati come idolatria e rifiutava la tavoletta commemorativa, scontrandosi frontalmente con l’ordine di Joseon fondato sulla pietà filiale.',
    },
  },
  {
    id: 'sinyu',
    question: {
      ko: '1801년 신유박해 때 박해를 주도한 왕실 인물은?',
      en: 'Which royal figure led the Sinyu Persecution of 1801?',
      es: '¿Qué miembro de la realeza dirigió la persecución Sinyu de 1801?',
      fr: 'Quel membre de la famille royale a mené la persécution Sinyu de 1801 ?',
      pt: 'Que membro da realeza liderou a perseguição Sinyu de 1801?',
      it: 'Quale membro della famiglia reale guidò la persecuzione Sinyu del 1801?',
    },
    choices: [
      {
        ko: '정순왕후',
        en: 'Queen Jeongsun',
        es: 'La reina Jeongsun',
        fr: 'La reine Jeongsun',
        pt: 'A rainha Jeongsun',
        it: 'La regina Jeongsun',
      },
      {
        ko: '흥선대원군',
        en: 'Heungseon Daewongun',
        es: 'Heungseon Daewongun',
        fr: 'Heungseon Daewongun',
        pt: 'Heungseon Daewongun',
        it: 'Heungseon Daewongun',
      },
      {
        ko: '명성왕후',
        en: 'Queen Myeongseong',
        es: 'La reina Myeongseong',
        fr: 'La reine Myeongseong',
        pt: 'A rainha Myeongseong',
        it: 'La regina Myeongseong',
      },
      {
        ko: '인수대비',
        en: 'Queen Insu',
        es: 'La reina Insu',
        fr: 'La reine Insu',
        pt: 'A rainha Insu',
        it: 'La regina Insu',
      },
    ],
    answer: 0,
    hint: {
      ko: '어린 임금을 대신해 나라를 다스리던 왕실 여성입니다.',
      en: 'She was a royal woman ruling on behalf of a child king.',
      es: 'Era una mujer de la realeza que gobernaba en nombre de un rey niño.',
      fr: 'C’était une femme de la famille royale qui gouvernait au nom d’un roi enfant.',
      pt: 'Era uma mulher da realeza que governava em nome de um rei criança.',
      it: 'Era una donna della famiglia reale che governava al posto di un re bambino.',
    },
    explanation: {
      ko: '정조가 승하하고 11세 순조가 즉위하자 대왕대비 정순왕후가 수렴청정을 하며, 천주교에 우호적이던 남인을 제거하려 했습니다.',
      en: 'After King Jeongjo died and 11-year-old Sunjo took the throne, Queen Dowager Jeongsun ruled as regent and sought to purge the Namin faction friendly to Catholicism.',
      es: 'Tras la muerte del rey Jeongjo y la subida al trono de Sunjo, de 11 años, la reina viuda Jeongsun gobernó como regente y quiso eliminar a la facción Namin, favorable al catolicismo.',
      fr: 'À la mort du roi Jeongjo, Sunjo monta sur le trône à 11 ans ; la reine douairière Jeongsun exerça la régence et voulut éliminer la faction Namin, favorable au catholicisme.',
      pt: 'Com a morte do rei Jeongjo e a subida ao trono de Sunjo, aos 11 anos, a rainha-viúva Jeongsun governou como regente e quis eliminar a facção Namin, favorável ao catolicismo.',
      it: 'Alla morte del re Jeongjo salì al trono Sunjo, di 11 anni; la regina vedova Jeongsun governò come reggente e volle eliminare la fazione Namin, favorevole al cattolicesimo.',
    },
  },
  {
    id: 'imbert',
    question: {
      ko: '1839년 기해박해 때 순교한 파리외방전교회 선교사 세 명 중 조선대목구장(주교)은?',
      en: 'Of the three Paris Foreign Missions priests martyred in the Gihae Persecution of 1839, who was the bishop of Joseon?',
      es: 'De los tres sacerdotes de las Misiones Extranjeras de París martirizados en la persecución Gihae de 1839, ¿quién era el obispo de Joseon?',
      fr: 'Parmi les trois prêtres des Missions étrangères de Paris martyrisés lors de la persécution Gihae de 1839, lequel était l’évêque de Joseon ?',
      pt: 'Dos três padres das Missões Estrangeiras de Paris martirizados na perseguição Gihae de 1839, qual era o bispo de Joseon?',
      it: 'Dei tre sacerdoti delle Missioni Estere di Parigi martirizzati nella persecuzione Gihae del 1839, chi era il vescovo di Joseon?',
    },
    choices: [
      { ko: '모방', en: 'Maubant', es: 'Maubant', fr: 'Maubant', pt: 'Maubant', it: 'Maubant' },
      { ko: '샤스탕', en: 'Chastan', es: 'Chastan', fr: 'Chastan', pt: 'Chastan', it: 'Chastan' },
      { ko: '앵베르', en: 'Imbert', es: 'Imbert', fr: 'Imbert', pt: 'Imbert', it: 'Imbert' },
      { ko: '페레올', en: 'Ferréol', es: 'Ferréol', fr: 'Ferréol', pt: 'Ferréol', it: 'Ferréol' },
    ],
    answer: 2,
    hint: {
      ko: '교구장이었던 이의 이름은 ㅇ으로 시작합니다.',
      en: 'His name begins with the letter I.',
      es: 'Su nombre empieza por la letra I.',
      fr: 'Son nom commence par la lettre I.',
      pt: 'Seu nome começa com a letra I.',
      it: 'Il suo nome inizia con la lettera I.',
    },
    explanation: {
      ko: '기해박해로 앵베르 주교와 모방·샤스탕 신부, 세 선교사가 순교했습니다.',
      en: 'In the Gihae Persecution, Bishop Imbert and Frs. Maubant and Chastan, the three missionaries, were martyred.',
      es: 'En la persecución Gihae fueron martirizados los tres misioneros: el obispo Imbert y los padres Maubant y Chastan.',
      fr: 'Lors de la persécution Gihae, les trois missionnaires — Mgr Imbert et les PP. Maubant et Chastan — furent martyrisés.',
      pt: 'Na perseguição Gihae foram martirizados os três missionários: Dom Imbert e os padres Maubant e Chastan.',
      it: 'Nella persecuzione Gihae furono martirizzati i tre missionari: il vescovo Imbert e i padri Maubant e Chastan.',
    },
  },
  {
    id: 'byeongin',
    question: {
      ko: '1866년부터 시작된 병인박해를 주도한 인물은?',
      en: 'Who led the Byeongin Persecution that began in 1866?',
      es: '¿Quién dirigió la persecución Byeongin, que comenzó en 1866?',
      fr: 'Qui a mené la persécution Byeongin, commencée en 1866 ?',
      pt: 'Quem liderou a perseguição Byeongin, iniciada em 1866?',
      it: 'Chi guidò la persecuzione Byeongin, iniziata nel 1866?',
    },
    choices: [
      {
        ko: '이승훈',
        en: 'Yi Seung-hun',
        es: 'Yi Seung-hun',
        fr: 'Yi Seung-hun',
        pt: 'Yi Seung-hun',
        it: 'Yi Seung-hun',
      },
      {
        ko: '흥선대원군',
        en: 'Heungseon Daewongun',
        es: 'Heungseon Daewongun',
        fr: 'Heungseon Daewongun',
        pt: 'Heungseon Daewongun',
        it: 'Heungseon Daewongun',
      },
      {
        ko: '정순왕후',
        en: 'Queen Jeongsun',
        es: 'La reina Jeongsun',
        fr: 'La reine Jeongsun',
        pt: 'A rainha Jeongsun',
        it: 'La regina Jeongsun',
      },
      {
        ko: '남종삼',
        en: 'Nam Jong-sam',
        es: 'Nam Jong-sam',
        fr: 'Nam Jong-sam',
        pt: 'Nam Jong-sam',
        it: 'Nam Jong-sam',
      },
    ],
    answer: 1,
    hint: {
      ko: '고종의 아버지로, 쇄국 정책을 펼친 인물입니다.',
      en: 'He was King Gojong’s father and pursued a policy of isolation.',
      es: 'Era el padre del rey Gojong y siguió una política de aislamiento.',
      fr: 'C’était le père du roi Gojong, partisan d’une politique de fermeture.',
      pt: 'Era o pai do rei Gojong e seguiu uma política de isolamento.',
      it: 'Era il padre del re Gojong e seguì una politica di isolamento.',
    },
    explanation: {
      ko: '실권을 잡은 흥선대원군이 강력한 쇄국·왕권강화 정책을 펴던 때 일어난, 한국 천주교 역사상 가장 큰 박해입니다.',
      en: 'It broke out while Heungseon Daewongun held power and pursued strict isolation and royal authority, and it was the largest persecution in Korean Catholic history.',
      es: 'Estalló cuando Heungseon Daewongun tenía el poder y aplicaba una estricta política de aislamiento y refuerzo del poder real; fue la mayor persecución de la historia católica coreana.',
      fr: 'Elle éclata alors que Heungseon Daewongun détenait le pouvoir et menait une politique stricte de fermeture et de renforcement du pouvoir royal ; ce fut la plus grande persécution de l’histoire catholique coréenne.',
      pt: 'Ela estourou quando Heungseon Daewongun detinha o poder e aplicava uma rígida política de isolamento e fortalecimento do poder real; foi a maior perseguição da história católica coreana.',
      it: 'Scoppiò mentre Heungseon Daewongun deteneva il potere e attuava una rigida politica di isolamento e di rafforzamento del potere regio; fu la più grande persecuzione della storia cattolica coreana.',
    },
  },
  {
    id: 'canonization-1984',
    question: {
      ko: '1984년 서울 여의도광장에서 103위 시성식을 연 교황은?',
      en: 'Which pope held the canonization of the 103 martyrs at Yeouido Plaza in Seoul in 1984?',
      es: '¿Qué papa celebró la canonización de los 103 mártires en la plaza de Yeouido, en Seúl, en 1984?',
      fr: 'Quel pape a célébré la canonisation des 103 martyrs sur la place de Yeouido, à Séoul, en 1984 ?',
      pt: 'Que papa celebrou a canonização dos 103 mártires na praça de Yeouido, em Seul, em 1984?',
      it: 'Quale papa celebrò la canonizzazione dei 103 martiri in piazza Yeouido, a Seul, nel 1984?',
    },
    choices: [
      {
        ko: '프란치스코',
        en: 'Francis',
        es: 'Francisco',
        fr: 'François',
        pt: 'Francisco',
        it: 'Francesco',
      },
      {
        ko: '베네딕토 16세',
        en: 'Benedict XVI',
        es: 'Benedicto XVI',
        fr: 'Benoît XVI',
        pt: 'Bento XVI',
        it: 'Benedetto XVI',
      },
      {
        ko: '바오로 6세',
        en: 'Paul VI',
        es: 'Pablo VI',
        fr: 'Paul VI',
        pt: 'Paulo VI',
        it: 'Paolo VI',
      },
      {
        ko: '요한 바오로 2세',
        en: 'John Paul II',
        es: 'Juan Pablo II',
        fr: 'Jean-Paul II',
        pt: 'João Paulo II',
        it: 'Giovanni Paolo II',
      },
    ],
    answer: 3,
    hint: {
      ko: '한국 천주교 200주년을 기념해 방한한 폴란드 출신 교황입니다.',
      en: 'The Polish pope who visited Korea for the 200th anniversary of its Church.',
      es: 'El papa polaco que visitó Corea por el bicentenario de su Iglesia.',
      fr: 'Le pape polonais venu en Corée pour le bicentenaire de son Église.',
      pt: 'O papa polonês que visitou a Coreia pelo bicentenário de sua Igreja.',
      it: 'Il papa polacco che visitò la Corea per il bicentenario della sua Chiesa.',
    },
    explanation: {
      ko: '1984년 5월 6일 요한 바오로 2세 교황이 여의도광장에서 103위를 성인으로 선포했습니다. 14세기 아비뇽 시기 이후 처음으로 바티칸 밖에서 열린 시성식으로 알려져 있습니다.',
      en: 'On 6 May 1984 Pope John Paul II declared the 103 martyrs saints at Yeouido Plaza. It is known as the first canonization held outside the Vatican since the Avignon period of the 14th century.',
      es: 'El 6 de mayo de 1984 el papa Juan Pablo II proclamó santos a los 103 mártires en la plaza de Yeouido. Se considera la primera canonización celebrada fuera del Vaticano desde el período de Aviñón, en el siglo XIV.',
      fr: 'Le 6 mai 1984, le pape Jean-Paul II a proclamé saints les 103 martyrs sur la place de Yeouido. Elle passe pour la première canonisation célébrée hors du Vatican depuis la période d’Avignon, au XIVe siècle.',
      pt: 'Em 6 de maio de 1984 o papa João Paulo II proclamou santos os 103 mártires na praça de Yeouido. É considerada a primeira canonização celebrada fora do Vaticano desde o período de Avignon, no século XIV.',
      it: 'Il 6 maggio 1984 papa Giovanni Paolo II proclamò santi i 103 martiri in piazza Yeouido. È ritenuta la prima canonizzazione celebrata fuori dal Vaticano dal periodo avignonese, nel XIV secolo.',
    },
  },
  {
    id: 'beatification-2014',
    question: {
      ko: '2014년 8월 서울 광화문광장에서 시복식이 열린 「윤지충 바오로와 동료 순교자」는 모두 몇 위일까?',
      en: 'In August 2014, “Paul Yun Ji-chung and Companions” were beatified at Gwanghwamun Square. How many martyrs in all?',
      es: 'En agosto de 2014, «Pablo Yun Ji-chung y compañeros mártires» fueron beatificados en la plaza de Gwanghwamun. ¿Cuántos mártires eran en total?',
      fr: 'En août 2014, « Paul Yun Ji-chung et ses compagnons martyrs » ont été béatifiés sur la place Gwanghwamun. Combien de martyrs en tout ?',
      pt: 'Em agosto de 2014, «Paulo Yun Ji-chung e companheiros mártires» foram beatificados na praça Gwanghwamun. Quantos mártires eram ao todo?',
      it: 'Nell’agosto 2014 «Paolo Yun Ji-chung e compagni martiri» furono beatificati in piazza Gwanghwamun. Quanti martiri in tutto?',
    },
    choices: [
      { ko: '24위', en: '24', es: '24', fr: '24', pt: '24', it: '24' },
      { ko: '79위', en: '79', es: '79', fr: '79', pt: '79', it: '79' },
      { ko: '124위', en: '124', es: '124', fr: '124', pt: '124', it: '124' },
      { ko: '103위', en: '103', es: '103', fr: '103', pt: '103', it: '103' },
    ],
    answer: 2,
    hint: {
      ko: '103위보다 많은 수입니다.',
      en: 'More than 103.',
      es: 'Más de 103.',
      fr: 'Plus de 103.',
      pt: 'Mais de 103.',
      it: 'Più di 103.',
    },
    explanation: {
      ko: '2014년 8월 16일 프란치스코 교황이 윤지충 바오로와 동료 순교자 124위를 시복했습니다.',
      en: 'On 16 August 2014 Pope Francis beatified Paul Yun Ji-chung and his companions, 124 martyrs in all.',
      es: 'El 16 de agosto de 2014 el papa Francisco beatificó a Pablo Yun Ji-chung y sus compañeros: 124 mártires en total.',
      fr: 'Le 16 août 2014, le pape François a béatifié Paul Yun Ji-chung et ses compagnons : 124 martyrs en tout.',
      pt: 'Em 16 de agosto de 2014 o papa Francisco beatificou Paulo Yun Ji-chung e seus companheiros: 124 mártires ao todo.',
      it: 'Il 16 agosto 2014 papa Francesco beatificò Paolo Yun Ji-chung e i suoi compagni: 124 martiri in tutto.',
    },
  },
];

/** 기존 100문항에 난이도와(확인된 것은) 출처를 붙인다. */
function withMeta(quiz: HolyQuiz): HolyQuiz {
  const sources = SOURCES_OF[quiz.id];
  return { ...quiz, level: LEVEL_OF[quiz.id], ...(sources ? { sources } : {}) };
}

/** 기존 100문항 — 순서가 곧 옛 날짜별 순환 순서였다. */
export const CLASSIC_QUIZZES: HolyQuiz[] = [...CORE_QUIZZES, ...EXTRA_QUIZZES, ...FUN_QUIZZES].map(withMeta);

/** 공식 출처로 새로 만든 «배움» 문항 — 모두 난이도와 출처가 있다. */
export const LEARN_QUIZZES: HolyQuiz[] = [...LEARN_A, ...LEARN_B];

/** 전체 문항(적응형 퀴즈의 문제 은행). */
export const HOLY_QUIZZES: HolyQuiz[] = [...CLASSIC_QUIZZES, ...LEARN_QUIZZES];
