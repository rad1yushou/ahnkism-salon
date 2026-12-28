import type { StaffMember } from '@/constants/staff';
import type { PublicProfile } from '@/lib/staff-publication';

// Reviewed against the published profiles on 2026-12-28. If a specialty changes,
// do not keep presenting a stale headline. Explicit editor values always win.
export const STAFF_HEADLINES: Record<string, { name: string; sourceStrengths: string; title: string; lead: string }> = {
  "kazuki": {
    "name": "KAZUKI",
    "sourceStrengths": "手触りを整えたいのか、くせを伸ばしたいのか。\n髪質改善ヘアエステ・縮毛矯正のメニュー選びから、ご相談ください。",
    "title": "髪質改善、\n何を選ぶか迷ったら。",
    "lead": "仕上がりだけでなく、選んだ理由まで。\n髪の状態と履歴から、あなたに合う施術を考えます。"
  },
  "maiya": {
    "name": "maiya",
    "sourceStrengths": "忙しい毎日でも扱いやすい、自然なまとまりのある髪と、柔らかな透明感カラーが得意です。AHNKISM LABOで髪の状態に合わせて薬剤を選び、縮毛矯正とヘアエステを目的に応じて使い分けます。",
    "title": "忙しい朝に、\nまとまる髪を考える。",
    "lead": "うねりなのか、乾燥なのか。\n今の髪と暮らしに合わせて、ストレート・ケア・色を選びます。"
  },
  "hana": {
    "name": "HANA",
    "sourceStrengths": "自然なストレートに加えて、艶カラーや今っぽいレイヤーも楽しみたい方のスタイルづくりが得意です。AHNKISM LABOで、うねりは縮毛矯正、質感はヘアエステと目的を分けて選びます。",
    "title": "自然なストレートに、\n好きなデザインも。",
    "lead": "うねりを伸ばすことと、質感を整えること。\n目的を分けて、カラーやレイヤーとの組み合わせを考えます。"
  },
  "aki": {
    "name": "AKI",
    "sourceStrengths": "まとまりのある艶髪に、顔周りやレイヤーで華やかさを加えるスタイルが得意です。AHNKISM LABOで髪質改善ストレートとヘアエステを使い分け、透明感カラーや韓国ワンホン風の仕上げまで考えます。",
    "title": "まとまりも、\n顔周りの華やかさも。",
    "lead": "艶のある髪に、どんな動きを足そう。\n髪の状態と巻く習慣から、ケアとレイヤーのバランスを考えます。"
  },
  "yuya": {
    "name": "YUYA",
    "sourceStrengths": "レイヤーを楽しみたい。でも、家でも扱いやすくしたい。\n髪質とスタイリング習慣から考えるレイヤーカット。",
    "title": "レイヤーを、\n家でも楽しむために。",
    "lead": "広がりや巻き方の不安も、一緒に。\n髪質と普段のスタイリングから、段の入れ方を考えます。"
  },
  "sida": {
    "name": "SIDA",
    "sourceStrengths": "長さと重さを残して、上品なレイヤーを楽しみたい方へ。\nAHNKISM NITで結ぶ習慣や毛量を踏まえて形を考え、落ち着いたブラウンやオリーブの透明感カラーを合わせます。",
    "title": "長さと重さを残して、\nレイヤーを楽しむ。",
    "lead": "結べる長さも、毛先の厚みも大切に。\n普段の過ごし方から、段の入れ方と落ち着いた色を考えます。"
  },
  "rihoka": {
    "name": "RIHOKA",
    "sourceStrengths": "切りっぱなしも、韓国風も。\n好きな雰囲気と毎日の過ごし方から考える、ボブの相談。",
    "title": "ボブにしたい、\nその気持ちから。",
    "lead": "切りっぱなしも、韓国風も。\n好きな雰囲気と毎日の手入れから、長さと形を考えます。"
  },
  "maco": {
    "name": "MACO",
    "sourceStrengths": "初めてのハッシュカットやウルフを、顔周りから段階的に楽しめるレイヤーが得意です。AHNKISM NITで、ナチュラルからザクザクまで段の量を選び、ブリーチなしのカラーとも合わせます。",
    "title": "初めてのウルフ、\n顔周りからでも。",
    "lead": "ナチュラルにするか、動きを出すか。\nハッシュカットやレイヤーを、自分に合う変化から選びます。"
  },
  "reina": {
    "name": "REINA",
    "sourceStrengths": "スパイキーショートやフェード、メンズパーマなど、メンズスタイル専門で担当しています。AHNKISM NITで、オフィスカジュアルからシティボーイ風まで、生活と骨格に合わせて刈り上げの高さや動きを決めます。",
    "title": "メンズヘアを、\n自分の毎日に合わせて。",
    "lead": "フェード、ショート、パーマ。\n仕事の日の見え方と朝のセットから、形と動きを考えます。"
  },
  "ryutaro": {
    "name": "RYUTARO",
    "sourceStrengths": "初めてのカラーから、ミルクティーベージュやハイトーンまで、ベージュ・ブラウン系の色づくりが得意です。AHNKISM NITで、ブリーチあり・なしそれぞれの仕上がりと色落ちまで比べて説明します。",
    "title": "そのベージュ、\nどう叶えるかから。",
    "lead": "初めてのカラーも、ハイトーンも。\nブリーチの有無と色落ちを比べて、髪色を選びます。"
  },
  "tatsusi": {
    "name": "TATSUSHI",
    "sourceStrengths": "なりたい髪色と、これまでの履歴を一緒に。\nハイトーン・ブリーチカラーを、無理のない進め方から相談。",
    "title": "なりたい髪色、\nそこまでの道筋から。",
    "lead": "ハイトーンも、初めてのブリーチも。\nこれまでの履歴と色落ちまで見据えて、進め方を考えます。"
  },
  "shoma": {
    "name": "SHOMA",
    "sourceStrengths": "顔周りの後れ毛とくびれのシルエットで、上品な中韓MIXスタイルをつくります。AHNKISM ELUで、グレージュの艶カラーや髪質改善と組み合わせ、巻いた日の仕上がりまで設計します。",
    "title": "韓国風に、\n自分らしい上品さを。",
    "lead": "顔周りの後れ毛から、くびれの形まで。\n艶カラーと巻いた日の仕上がりを合わせて考えます。"
  },
  "rie": {
    "name": "RIE",
    "sourceStrengths": "ボブに動きを出す、大人っぽいボブパーマやニュアンスパーマが得意です。AHNKISM NITで、ミニボブや切りっぱなしボブの形に合わせて、朝のセットを続けやすいかかり方を選びます。",
    "title": "いつものボブに、\n動きという選択を。",
    "lead": "大人っぽいパーマも、さりげないニュアンスも。\n今のボブの形と朝の手入れから、かかり方を考えます。"
  },
  "mina": {
    "name": "MINA",
    "sourceStrengths": "自然だけど少しおしゃれに見える、顔周りや後れ毛のあるレイヤーが得意です。AHNKISM NITで、骨格や肌色に合わせたカットとカラーに加えて、家で再現しやすい巻き方まで伝えます。",
    "title": "自然なままで、\n少し雰囲気を変えたい。",
    "lead": "顔周りと後れ毛に、自分らしさを。\nカットや色だけでなく、家での巻き方まで一緒に考えます。"
  },
  "hiro": {
    "name": "HIRO",
    "sourceStrengths": "暗めの髪でも軽さが出るワンカールレイヤーと、赤みを抑えたオリーブ系の透明感カラーが得意です。AHNKISM ELUで、骨格や顔パーツのバランスから顔周りを設計します。",
    "title": "暗めの髪にも、\n軽さと透明感を。",
    "lead": "ワンカールの動きと、オリーブ系の色。\n顔周りのバランスから、似合う組み合わせを考えます。"
  },
  "nao": {
    "name": "NAO",
    "sourceStrengths": "NAOは現在サロンワークを休止しており、復帰時期は未定です。これまでAHNKISM ELUで、肌に馴染むブリーチなしの透明感カラーと、結べる長さを残す自然な似合わせカットを担当してきました。",
    "title": "肌になじむ色と、\n自然なシルエット。",
    "lead": "これまで担当してきた、透明感カラーと似合わせカット。\n現在サロンワークを休止しており、復帰時期は未定です。"
  },
  "koji": {
    "name": "KOJI",
    "sourceStrengths": "ワンカールで動くレイヤーと、髪の状態に合わせたケア。\nすき過ぎやまとまりにくさが気になる方も、AHNKISM ELUで今できる範囲から整え方を考えましょう。",
    "title": "軽くしすぎた髪も、\n今できることから。",
    "lead": "毛先の厚みと、ワンカールの動き。\n髪の状態を見ながら、カットとケアの進め方を考えます。"
  },
  "umi": {
    "name": "UMI",
    "sourceStrengths": "正面だけでなく、横や後ろ姿まで計算した韓国トレンドのレイヤーが得意です。AHNKISM ELUで、カット・カラー・スタイリングを組み合わせて全方向のシルエットをつくります。",
    "title": "横顔も、後ろ姿も。\n韓国レイヤーを楽しむ。",
    "lead": "正面だけでなく、全体のシルエットから。\nカット・カラー・巻き方を合わせて、好きな雰囲気を考えます。"
  },
  "rina": {
    "name": "RINA",
    "sourceStrengths": "ブラウンやベージュ、グレージュの柔らかな艶カラーと、巻く日も考えた髪質改善が得意です。AHNKISM ELUで、カラーを続けていく前提で、色とケアの組み合わせを考えます。",
    "title": "柔らかな艶カラーを、\nこれからも楽しむために。",
    "lead": "ブラウン、ベージュ、グレージュ。\n色落ちと巻く日のことまで、カラーとケアを一緒に考えます。"
  },
  "mizuho": {
    "name": "MIZUHO",
    "sourceStrengths": "ミディアムの長さでも楽しめる上品な韓国レイヤーと、透明感のある艶カラーが得意です。AHNKISM ELUで骨格と好みに合わせ、巻いたときの艶まで考えて仕上げます。",
    "title": "ミディアムにも、\n韓国風のくびれを。",
    "lead": "肩ではねる長さも、デザインを考えるきっかけに。\n骨格や好みから、レイヤーと艶カラーを組み合わせます。"
  }
};

export function staffHero(member: StaffMember, profile?: PublicProfile) {
  const candidate = STAFF_HEADLINES[member.slug];
  const initial = profile && candidate?.name === member.name && candidate.sourceStrengths.trim() === profile.strengths.trim() ? candidate : undefined;
  const title = profile?.heroTitle?.trim() || initial?.title || (profile ? 'あなたの髪に、\n合うスタイルを。' : member.name);
  const lead = profile?.heroLead?.trim() || (profile?.heroTitle?.trim() ? profile.strengths : initial?.lead) || profile?.strengths || '';
  return { title, lead };
}
