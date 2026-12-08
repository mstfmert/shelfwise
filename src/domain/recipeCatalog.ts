import type { Recipe } from './recipes';

/**
 * Simple everyday recipes that use up common fresh food. Written for this app; quantities
 * are left loose on purpose, since the point is to use what is already there.
 */
export const RECIPES: readonly Recipe[] = [
  {
    id: 'cheese-omelette',
    minutes: 10,
    ingredients: ['egg', 'cheese', 'butter'],
    text: {
      en: {
        title: 'Cheese omelette',
        steps: [
          'Beat 2 to 3 eggs with a pinch of salt.',
          'Melt a little butter in a pan over medium heat and pour in the eggs.',
          'When the edges set, scatter grated cheese over one half.',
          'Fold the omelette over and cook for one more minute.',
        ],
      },
      de: {
        title: 'Käseomelett',
        steps: [
          '2 bis 3 Eier mit einer Prise Salz verquirlen.',
          'Etwas Butter in einer Pfanne bei mittlerer Hitze schmelzen und die Eier hineingießen.',
          'Sobald die Ränder fest werden, geriebenen Käse auf eine Hälfte streuen.',
          'Das Omelett zusammenklappen und noch eine Minute garen.',
        ],
      },
      tr: {
        title: 'Peynirli omlet',
        steps: [
          '2-3 yumurtayı bir tutam tuzla çırp.',
          'Tavada orta ateşte biraz tereyağı erit, yumurtaları dök.',
          'Kenarları tutunca bir yarısına rendelenmiş peynir serp.',
          'Omleti ikiye katla, bir dakika daha pişir.',
        ],
      },
    },
  },
  {
    id: 'menemen',
    minutes: 15,
    ingredients: ['egg', 'tomato', 'pepper'],
    text: {
      en: {
        title: 'Menemen (Turkish eggs with tomato)',
        steps: [
          'Fry chopped peppers in a little oil until soft.',
          'Add chopped or grated tomatoes and cook until most of the juice is gone.',
          'Crack in the eggs, stir gently and take off the heat while still soft.',
          'Season with salt and chilli flakes and eat with bread.',
        ],
      },
      de: {
        title: 'Menemen (türkisches Rührei mit Tomate)',
        steps: [
          'Gehackte Paprika in etwas Öl weich braten.',
          'Gehackte oder geriebene Tomaten dazugeben und einkochen, bis kaum Saft übrig ist.',
          'Die Eier hineinschlagen, sanft rühren und noch cremig vom Herd nehmen.',
          'Mit Salz und Chiliflocken würzen und mit Brot essen.',
        ],
      },
      tr: {
        title: 'Menemen',
        steps: [
          'Doğranmış biberleri biraz yağda yumuşayana kadar kavur.',
          'Doğranmış ya da rendelenmiş domatesi ekle, suyunu çekene kadar pişir.',
          'Yumurtaları kır, hafifçe karıştır ve sulu kıvamdayken ocaktan al.',
          'Tuz ve pul biberle tatlandır, ekmekle ye.',
        ],
      },
    },
  },
  {
    id: 'shakshuka',
    minutes: 25,
    ingredients: ['egg', 'tomato', 'onion', 'pepper'],
    text: {
      en: {
        title: 'Shakshuka',
        steps: [
          'Soften sliced onion and peppers in oil with a little cumin and paprika.',
          'Add chopped tomatoes and simmer for 10 minutes into a thick sauce.',
          'Make small hollows, crack an egg into each and cover the pan.',
          'Cook until the whites are set but the yolks still run.',
        ],
      },
      de: {
        title: 'Shakshuka',
        steps: [
          'Zwiebel- und Paprikastreifen in Öl mit etwas Kreuzkümmel und Paprikapulver weich dünsten.',
          'Gehackte Tomaten dazugeben und 10 Minuten zu einer dicken Soße köcheln.',
          'Kleine Mulden machen, je ein Ei hineinschlagen und die Pfanne abdecken.',
          'Garen, bis das Eiweiß fest und das Eigelb noch flüssig ist.',
        ],
      },
      tr: {
        title: 'Şakşuka usulü yumurta',
        steps: [
          'Soğan ve biberi biraz kimyon ve toz biberle yağda yumuşat.',
          'Doğranmış domatesi ekle, 10 dakika koyu bir sos olana kadar kaynat.',
          'Sosta küçük çukurlar aç, her birine bir yumurta kır ve tavanın kapağını kapat.',
          'Akları pişip sarıları akışkan kalana kadar pişir.',
        ],
      },
    },
  },
  {
    id: 'french-toast',
    minutes: 15,
    ingredients: ['bread', 'egg', 'milk'],
    text: {
      en: {
        title: 'French toast',
        steps: [
          'Whisk 2 eggs with a splash of milk, a little sugar and cinnamon.',
          'Soak slices of bread (day-old is best) for a few seconds on each side.',
          'Fry in butter or oil until golden on both sides.',
          'Serve with fruit, honey or jam.',
        ],
      },
      de: {
        title: 'Arme Ritter',
        steps: [
          '2 Eier mit einem Schuss Milch, etwas Zucker und Zimt verquirlen.',
          'Brotscheiben (am besten vom Vortag) auf jeder Seite kurz einweichen.',
          'In Butter oder Öl von beiden Seiten goldbraun braten.',
          'Mit Obst, Honig oder Marmelade servieren.',
        ],
      },
      tr: {
        title: 'Yumurtalı ekmek',
        steps: [
          '2 yumurtayı biraz süt, tuz ya da şeker ve tarçınla çırp.',
          'Ekmek dilimlerini (bayat olanlar en iyisi) iki yüzünü de birkaç saniye bulamaca batır.',
          'Tereyağında ya da yağda iki yüzü de kızarana kadar pişir.',
          'Meyve, bal ya da reçelle servis et.',
        ],
      },
    },
  },
  {
    id: 'pancakes',
    minutes: 20,
    ingredients: ['milk', 'egg', 'butter'],
    text: {
      en: {
        title: 'Pancakes',
        steps: [
          'Whisk 1 egg, 250 ml milk, 150 g flour, a spoon of sugar and a pinch of salt.',
          'Stir in a spoon of melted butter and let the batter rest for 5 minutes.',
          'Cook small ladlefuls in a lightly greased pan until bubbles appear, then flip.',
          'Serve warm with fruit or syrup.',
        ],
      },
      de: {
        title: 'Pfannkuchen',
        steps: [
          '1 Ei, 250 ml Milch, 150 g Mehl, einen Löffel Zucker und eine Prise Salz verrühren.',
          'Einen Löffel geschmolzene Butter unterrühren und den Teig 5 Minuten ruhen lassen.',
          'Kleine Kellen Teig in einer leicht gefetteten Pfanne backen, bis Blasen entstehen, dann wenden.',
          'Warm mit Obst oder Sirup servieren.',
        ],
      },
      tr: {
        title: 'Pankek',
        steps: [
          '1 yumurta, 250 ml süt, 150 g un, bir kaşık şeker ve bir tutam tuzu çırp.',
          'Bir kaşık eritilmiş tereyağı ekle ve hamuru 5 dakika dinlendir.',
          'Hafif yağlanmış tavaya küçük kepçelerle dök, kabarcıklar çıkınca çevir.',
          'Meyve ya da şurupla sıcak servis et.',
        ],
      },
    },
  },
  {
    id: 'banana-bread',
    minutes: 70,
    ingredients: ['banana', 'egg', 'butter'],
    text: {
      en: {
        title: 'Banana bread',
        steps: [
          'Mash 3 very ripe bananas and mix with 2 eggs and 80 g melted butter.',
          'Stir in 200 g flour, 100 g sugar and a teaspoon of baking powder.',
          'Pour into a lined loaf tin.',
          'Bake at 175 °C for about 55 minutes, until a skewer comes out clean.',
        ],
      },
      de: {
        title: 'Bananenbrot',
        steps: [
          '3 sehr reife Bananen zerdrücken und mit 2 Eiern und 80 g geschmolzener Butter mischen.',
          '200 g Mehl, 100 g Zucker und einen Teelöffel Backpulver unterrühren.',
          'In eine ausgelegte Kastenform füllen.',
          'Bei 175 °C etwa 55 Minuten backen, bis an einem Holzstäbchen nichts mehr klebt.',
        ],
      },
      tr: {
        title: 'Muzlu kek',
        steps: [
          '3 iyice olgun muzu ez, 2 yumurta ve 80 g eritilmiş tereyağıyla karıştır.',
          '200 g un, 100 g şeker ve bir tatlı kaşığı kabartma tozunu ekle.',
          'Kağıt serilmiş baton kek kalıbına dök.',
          '175 °C fırında yaklaşık 55 dakika, kürdan temiz çıkana kadar pişir.',
        ],
      },
    },
  },
  {
    id: 'banana-smoothie',
    minutes: 5,
    ingredients: ['banana', 'yogurt', 'milk'],
    text: {
      en: {
        title: 'Banana smoothie',
        steps: [
          'Put a ripe banana, a few spoons of yoghurt and a glass of milk in a blender.',
          'Add a spoon of oats or honey if you like.',
          'Blend until smooth and drink right away.',
        ],
      },
      de: {
        title: 'Bananen-Smoothie',
        steps: [
          'Eine reife Banane, ein paar Löffel Joghurt und ein Glas Milch in einen Mixer geben.',
          'Nach Belieben einen Löffel Haferflocken oder Honig dazugeben.',
          'Cremig mixen und sofort trinken.',
        ],
      },
      tr: {
        title: 'Muzlu smoothie',
        steps: [
          'Olgun bir muz, birkaç kaşık yoğurt ve bir bardak sütü blendera koy.',
          'İstersen bir kaşık yulaf ya da bal ekle.',
          'Pürüzsüz olana kadar çek ve hemen iç.',
        ],
      },
    },
  },
  {
    id: 'overnight-oats',
    minutes: 5,
    ingredients: ['oats', 'milk', 'berries'],
    text: {
      en: {
        title: 'Overnight oats',
        steps: [
          'Mix a cup of oats with a cup of milk in a jar.',
          'Stir in a little honey and a pinch of cinnamon.',
          'Top with berries, close the jar and leave in the fridge overnight.',
        ],
      },
      de: {
        title: 'Overnight Oats',
        steps: [
          'Eine Tasse Haferflocken mit einer Tasse Milch in einem Glas mischen.',
          'Etwas Honig und eine Prise Zimt unterrühren.',
          'Mit Beeren belegen, das Glas schließen und über Nacht in den Kühlschrank stellen.',
        ],
      },
      tr: {
        title: 'Gece yulafı',
        steps: [
          'Bir kavanozda bir su bardağı yulafı bir su bardağı sütle karıştır.',
          'Biraz bal ve bir tutam tarçın ekle.',
          'Üstüne meyve koy, kavanozu kapat ve gece boyunca buzdolabında beklet.',
        ],
      },
    },
  },
  {
    id: 'tzatziki',
    minutes: 10,
    ingredients: ['yogurt', 'cucumber', 'garlic'],
    text: {
      en: {
        title: 'Tzatziki',
        steps: [
          'Grate a cucumber, salt it lightly and squeeze out the water.',
          'Mix with thick yoghurt and a finely chopped clove of garlic.',
          'Finish with olive oil and dried mint or dill.',
        ],
      },
      de: {
        title: 'Tzatziki',
        steps: [
          'Eine Gurke reiben, leicht salzen und das Wasser ausdrücken.',
          'Mit dickem Joghurt und einer fein gehackten Knoblauchzehe mischen.',
          'Mit Olivenöl und getrockneter Minze oder Dill abschmecken.',
        ],
      },
      tr: {
        title: 'Cacık',
        steps: [
          'Salatalığı rendele, hafifçe tuzla ve suyunu sık.',
          'Süzme yoğurt ve ince doğranmış bir diş sarımsakla karıştır.',
          'Üzerine zeytinyağı ve kuru nane ya da dereotu ekle.',
        ],
      },
    },
  },
  {
    id: 'tomato-pasta',
    minutes: 20,
    ingredients: ['pasta', 'tomato', 'garlic', 'cheese'],
    text: {
      en: {
        title: 'Tomato pasta',
        steps: [
          'Cook the pasta in salted water.',
          'Meanwhile fry sliced garlic in olive oil, add chopped tomatoes and simmer for 10 minutes.',
          'Toss the drained pasta in the sauce with a splash of the cooking water.',
          'Serve with grated cheese.',
        ],
      },
      de: {
        title: 'Tomatenpasta',
        steps: [
          'Die Nudeln in Salzwasser kochen.',
          'Inzwischen Knoblauchscheiben in Olivenöl anbraten, gehackte Tomaten dazugeben und 10 Minuten köcheln.',
          'Die abgegossenen Nudeln mit einem Schuss Kochwasser in der Soße schwenken.',
          'Mit geriebenem Käse servieren.',
        ],
      },
      tr: {
        title: 'Domatesli makarna',
        steps: [
          'Makarnayı tuzlu suda haşla.',
          'Bu arada dilimlenmiş sarımsağı zeytinyağında kavur, doğranmış domatesi ekle ve 10 dakika pişir.',
          'Süzülmüş makarnayı biraz haşlama suyuyla sosun içinde karıştır.',
          'Rendelenmiş peynirle servis et.',
        ],
      },
    },
  },
  {
    id: 'mushroom-pasta',
    minutes: 25,
    ingredients: ['pasta', 'mushroom', 'cream', 'garlic'],
    text: {
      en: {
        title: 'Creamy mushroom pasta',
        steps: [
          'Cook the pasta in salted water.',
          'Fry sliced mushrooms in a hot pan until browned, then add chopped garlic.',
          'Pour in the cream, season and let it thicken for a few minutes.',
          'Stir in the pasta and serve with black pepper.',
        ],
      },
      de: {
        title: 'Pasta mit Pilzrahm',
        steps: [
          'Die Nudeln in Salzwasser kochen.',
          'Pilzscheiben in einer heißen Pfanne braun braten, dann gehackten Knoblauch dazugeben.',
          'Die Sahne angießen, würzen und einige Minuten eindicken lassen.',
          'Die Nudeln unterheben und mit schwarzem Pfeffer servieren.',
        ],
      },
      tr: {
        title: 'Kremalı mantarlı makarna',
        steps: [
          'Makarnayı tuzlu suda haşla.',
          'Dilimlenmiş mantarları kızgın tavada kızarana kadar sotele, sonra doğranmış sarımsağı ekle.',
          'Kremayı ekle, baharatla ve birkaç dakika koyulaşmasını bekle.',
          'Makarnayı karıştır, karabiberle servis et.',
        ],
      },
    },
  },
  {
    id: 'spinach-frittata',
    minutes: 25,
    ingredients: ['egg', 'spinach', 'cheese', 'onion'],
    text: {
      en: {
        title: 'Spinach and cheese frittata',
        steps: [
          'Soften a chopped onion in an ovenproof pan, then wilt the spinach in it.',
          'Beat 5 or 6 eggs with salt, pepper and grated or crumbled cheese.',
          'Pour over the spinach and cook gently until the edges set.',
          'Finish under the grill or in a hot oven for 5 minutes.',
        ],
      },
      de: {
        title: 'Frittata mit Spinat und Käse',
        steps: [
          'Eine gehackte Zwiebel in einer ofenfesten Pfanne glasig dünsten und den Spinat darin zusammenfallen lassen.',
          '5 bis 6 Eier mit Salz, Pfeffer und geriebenem oder zerbröseltem Käse verquirlen.',
          'Über den Spinat gießen und sanft garen, bis die Ränder stocken.',
          'Unter dem Grill oder im heißen Ofen 5 Minuten fertig backen.',
        ],
      },
      tr: {
        title: 'Ispanaklı peynirli frittata',
        steps: [
          'Fırına girebilen bir tavada doğranmış soğanı yumuşat, ıspanağı ekleyip sönmesini bekle.',
          '5-6 yumurtayı tuz, karabiber ve rendelenmiş ya da ufalanmış peynirle çırp.',
          'Ispanağın üzerine dök, kenarları tutana kadar kısık ateşte pişir.',
          'Izgarada ya da sıcak fırında 5 dakika daha pişir.',
        ],
      },
    },
  },
  {
    id: 'fried-rice',
    minutes: 20,
    ingredients: ['rice', 'egg', 'carrot', 'onion'],
    text: {
      en: {
        title: 'Egg fried rice',
        steps: [
          'Use cooked rice from the day before, broken up with your fingers.',
          'Stir-fry diced onion and carrot in a very hot pan for 3 minutes.',
          'Add the rice and fry until hot, then push it aside and scramble 2 eggs in the space.',
          'Mix everything with soy sauce and serve.',
        ],
      },
      de: {
        title: 'Gebratener Reis mit Ei',
        steps: [
          'Gekochten Reis vom Vortag nehmen und mit den Fingern auflockern.',
          'Zwiebel- und Karottenwürfel in einer sehr heißen Pfanne 3 Minuten pfannenrühren.',
          'Den Reis dazugeben und heiß braten, dann zur Seite schieben und 2 Eier in der Lücke stocken lassen.',
          'Alles mit Sojasoße vermischen und servieren.',
        ],
      },
      tr: {
        title: 'Yumurtalı kızarmış pilav',
        steps: [
          'Bir gün önceden kalan pişmiş pirinci elinle ayıkla.',
          'Doğranmış soğan ve havucu çok sıcak tavada 3 dakika çevir.',
          'Pirinci ekle ve ısınana kadar kavur, sonra kenara itip boşlukta 2 yumurtayı karıştırarak pişir.',
          'Hepsini soya sosuyla karıştırıp servis et.',
        ],
      },
    },
  },
  {
    id: 'potato-soup',
    minutes: 35,
    ingredients: ['potato', 'onion', 'carrot', 'cream'],
    text: {
      en: {
        title: 'Potato soup',
        steps: [
          'Soften a chopped onion in butter or oil.',
          'Add diced potatoes and carrots and cover with stock or water.',
          'Simmer for 20 minutes until soft, then blend until smooth.',
          'Stir in a splash of cream and season to taste.',
        ],
      },
      de: {
        title: 'Kartoffelsuppe',
        steps: [
          'Eine gehackte Zwiebel in Butter oder Öl glasig dünsten.',
          'Kartoffel- und Karottenwürfel dazugeben und mit Brühe oder Wasser bedecken.',
          '20 Minuten weich köcheln, dann fein pürieren.',
          'Einen Schuss Sahne einrühren und abschmecken.',
        ],
      },
      tr: {
        title: 'Patates çorbası',
        steps: [
          'Doğranmış soğanı tereyağında ya da yağda yumuşat.',
          'Küp doğranmış patates ve havucu ekle, üzerini et suyu ya da suyla ört.',
          'Yumuşayana kadar 20 dakika kaynat, sonra blenderdan geçir.',
          'Biraz krema ekle ve tuzunu ayarla.',
        ],
      },
    },
  },
  {
    id: 'lentil-soup',
    minutes: 35,
    ingredients: ['lentils', 'onion', 'carrot', 'lemon'],
    text: {
      en: {
        title: 'Red lentil soup',
        steps: [
          'Soften a chopped onion and a grated carrot in oil with a spoon of tomato paste.',
          'Add a cup of rinsed red lentils and about 5 cups of water or stock.',
          'Simmer for 25 minutes, then blend smooth.',
          'Serve with a squeeze of lemon and chilli butter on top.',
        ],
      },
      de: {
        title: 'Rote Linsensuppe',
        steps: [
          'Eine gehackte Zwiebel und eine geriebene Karotte mit einem Löffel Tomatenmark in Öl andünsten.',
          'Eine Tasse gewaschene rote Linsen und etwa 5 Tassen Wasser oder Brühe dazugeben.',
          '25 Minuten köcheln, dann fein pürieren.',
          'Mit einem Spritzer Zitrone und Chilibutter servieren.',
        ],
      },
      tr: {
        title: 'Mercimek çorbası',
        steps: [
          'Doğranmış soğanı ve rendelenmiş havucu bir kaşık salçayla yağda kavur.',
          'Bir su bardağı yıkanmış kırmızı mercimek ve yaklaşık 5 su bardağı su ya da et suyu ekle.',
          '25 dakika kaynat, sonra blenderdan geçir.',
          'Limon sıkıp üzerine pul biberli tereyağı gezdirerek servis et.',
        ],
      },
    },
  },
  {
    id: 'chicken-stir-fry',
    minutes: 25,
    ingredients: ['chicken', 'pepper', 'carrot', 'rice'],
    text: {
      en: {
        title: 'Chicken stir-fry with rice',
        steps: [
          'Start the rice cooking.',
          'Cut the chicken into strips and fry in a very hot pan until browned.',
          'Add sliced peppers and carrots and stir-fry for 4 minutes so they stay crisp.',
          'Add soy sauce and a little honey, toss and serve over the rice.',
        ],
      },
      de: {
        title: 'Hähnchenpfanne mit Reis',
        steps: [
          'Den Reis aufsetzen.',
          'Das Hähnchen in Streifen schneiden und in einer sehr heißen Pfanne anbraten.',
          'Paprika- und Karottenstreifen dazugeben und 4 Minuten pfannenrühren, damit sie knackig bleiben.',
          'Sojasoße und etwas Honig dazugeben, durchschwenken und auf dem Reis servieren.',
        ],
      },
      tr: {
        title: 'Pilav üstü sebzeli tavuk',
        steps: [
          'Pilavı ocağa koy.',
          'Tavuğu şeritler halinde doğra ve çok sıcak tavada kızart.',
          'Dilimlenmiş biber ve havucu ekle, diri kalsınlar diye 4 dakika çevir.',
          'Soya sosu ve biraz bal ekle, karıştır ve pilavın üzerinde servis et.',
        ],
      },
    },
  },
  {
    id: 'grilled-cheese',
    minutes: 10,
    ingredients: ['bread', 'cheese', 'butter', 'ham'],
    text: {
      en: {
        title: 'Ham and cheese toastie',
        steps: [
          'Butter the outside of two slices of bread.',
          'Fill with cheese and ham, buttered sides out.',
          'Cook in a pan over medium heat, pressing down, until golden and melted.',
        ],
      },
      de: {
        title: 'Schinken-Käse-Toast',
        steps: [
          'Zwei Brotscheiben außen mit Butter bestreichen.',
          'Mit Käse und Schinken belegen, die Butterseiten nach außen.',
          'In einer Pfanne bei mittlerer Hitze andrücken und braten, bis er goldbraun und der Käse geschmolzen ist.',
        ],
      },
      tr: {
        title: 'Kaşarlı sucuklu tost',
        steps: [
          'İki dilim ekmeğin dış yüzlerine tereyağı sür.',
          'Arasına peynir ve sucuk ya da jambon koy, yağlı yüzler dışta kalsın.',
          'Tavada orta ateşte bastırarak, kızarıp peynir eriyene kadar pişir.',
        ],
      },
    },
  },
  {
    id: 'apple-crumble',
    minutes: 45,
    ingredients: ['apple', 'butter', 'oats'],
    text: {
      en: {
        title: 'Apple crumble',
        steps: [
          'Slice 4 apples into a baking dish with a little sugar and cinnamon.',
          'Rub 80 g cold butter into 80 g flour, then mix in 60 g oats and 60 g sugar.',
          'Scatter the crumble over the apples.',
          'Bake at 190 °C for 30 minutes until golden and bubbling.',
        ],
      },
      de: {
        title: 'Apfel-Crumble',
        steps: [
          '4 Äpfel in Scheiben in eine Auflaufform geben, mit etwas Zucker und Zimt.',
          '80 g kalte Butter mit 80 g Mehl verreiben, dann 60 g Haferflocken und 60 g Zucker untermischen.',
          'Die Streusel über die Äpfel streuen.',
          'Bei 190 °C 30 Minuten goldbraun backen.',
        ],
      },
      tr: {
        title: 'Elmalı crumble',
        steps: [
          '4 elmayı dilimleyip biraz şeker ve tarçınla fırın kabına koy.',
          '80 g soğuk tereyağını 80 g unla ovala, sonra 60 g yulaf ve 60 g şeker ekle.',
          'Bu kumlu karışımı elmaların üzerine serp.',
          '190 °C fırında 30 dakika, üstü kızarana kadar pişir.',
        ],
      },
    },
  },
  {
    id: 'quesadilla',
    minutes: 15,
    ingredients: ['tortilla', 'cheese', 'pepper', 'chicken'],
    text: {
      en: {
        title: 'Quesadilla',
        steps: [
          'Scatter cheese, sliced peppers and any leftover chicken over half a tortilla.',
          'Fold it over and cook in a dry pan for 2 to 3 minutes on each side.',
          'Cut into wedges and serve with yoghurt or salsa.',
        ],
      },
      de: {
        title: 'Quesadilla',
        steps: [
          'Käse, Paprikastreifen und übriges Hähnchen auf eine Hälfte einer Tortilla streuen.',
          'Zuklappen und in einer Pfanne ohne Fett 2 bis 3 Minuten pro Seite braten.',
          'In Stücke schneiden und mit Joghurt oder Salsa servieren.',
        ],
      },
      tr: {
        title: 'Quesadilla',
        steps: [
          'Lavaşın yarısına peynir, dilimlenmiş biber ve artan tavuğu serp.',
          'İkiye katla ve yağsız tavada her yüzünü 2-3 dakika pişir.',
          'Dilimle, yoğurt ya da salsa ile servis et.',
        ],
      },
    },
  },
  {
    id: 'rice-pudding',
    minutes: 40,
    ingredients: ['rice', 'milk', 'lemon'],
    text: {
      en: {
        title: 'Rice pudding',
        steps: [
          'Simmer half a cup of rice in a cup of water until absorbed.',
          'Add a litre of milk, a strip of lemon peel and 4 spoons of sugar.',
          'Cook gently for 25 minutes, stirring often, until creamy.',
          'Pour into bowls, chill and dust with cinnamon.',
        ],
      },
      de: {
        title: 'Milchreis',
        steps: [
          'Eine halbe Tasse Reis in einer Tasse Wasser köcheln, bis es aufgesogen ist.',
          'Einen Liter Milch, ein Stück Zitronenschale und 4 Löffel Zucker dazugeben.',
          'Unter häufigem Rühren 25 Minuten sanft cremig kochen.',
          'In Schalen füllen, abkühlen lassen und mit Zimt bestäuben.',
        ],
      },
      tr: {
        title: 'Sütlaç',
        steps: [
          'Yarım su bardağı pirinci bir su bardağı suda suyunu çekene kadar haşla.',
          'Bir litre süt, bir parça limon kabuğu ve 4 kaşık şeker ekle.',
          'Sık sık karıştırarak 25 dakika kısık ateşte kıvam alana kadar pişir.',
          'Kaselere paylaştır, soğut ve tarçın serp.',
        ],
      },
    },
  },
  {
    id: 'roast-vegetables',
    minutes: 45,
    ingredients: ['zucchini', 'pepper', 'potato', 'onion'],
    text: {
      en: {
        title: 'Roast vegetables',
        steps: [
          'Cut potatoes, courgettes, peppers and onions into even chunks.',
          'Toss with olive oil, salt and dried herbs on a baking tray.',
          'Roast at 210 °C for about 35 minutes, turning once.',
        ],
      },
      de: {
        title: 'Ofengemüse',
        steps: [
          'Kartoffeln, Zucchini, Paprika und Zwiebeln in gleich große Stücke schneiden.',
          'Auf einem Blech mit Olivenöl, Salz und getrockneten Kräutern mischen.',
          'Bei 210 °C etwa 35 Minuten rösten, einmal wenden.',
        ],
      },
      tr: {
        title: 'Fırında sebze',
        steps: [
          'Patates, kabak, biber ve soğanı eşit parçalara doğra.',
          'Fırın tepsisinde zeytinyağı, tuz ve kuru otlarla harmanla.',
          '210 °C fırında yaklaşık 35 dakika, bir kez çevirerek pişir.',
        ],
      },
    },
  },
  {
    id: 'mashed-potatoes',
    minutes: 30,
    ingredients: ['potato', 'milk', 'butter'],
    text: {
      en: {
        title: 'Mashed potatoes',
        steps: [
          'Boil peeled potatoes in salted water for about 20 minutes until soft.',
          'Drain and let them steam dry for a minute.',
          'Mash with butter and warm milk until smooth, then season.',
        ],
      },
      de: {
        title: 'Kartoffelpüree',
        steps: [
          'Geschälte Kartoffeln in Salzwasser etwa 20 Minuten weich kochen.',
          'Abgießen und eine Minute ausdampfen lassen.',
          'Mit Butter und warmer Milch glatt stampfen und abschmecken.',
        ],
      },
      tr: {
        title: 'Patates püresi',
        steps: [
          'Soyulmuş patatesleri tuzlu suda yaklaşık 20 dakika yumuşayana kadar haşla.',
          'Süz ve bir dakika buharının çıkmasını bekle.',
          'Tereyağı ve ılık sütle pürüzsüz olana kadar ez, tuzunu ayarla.',
        ],
      },
    },
  },
  {
    id: 'bolognese',
    minutes: 40,
    ingredients: ['mince', 'pasta', 'tomato', 'onion'],
    text: {
      en: {
        title: 'Pasta bolognese',
        steps: [
          'Soften a chopped onion in oil, then brown the minced meat.',
          'Add chopped tomatoes and a spoon of tomato paste and simmer for 25 minutes.',
          'Cook the pasta and serve with the sauce and grated cheese.',
        ],
      },
      de: {
        title: 'Spaghetti Bolognese',
        steps: [
          'Eine gehackte Zwiebel in Öl andünsten, dann das Hackfleisch krümelig anbraten.',
          'Gehackte Tomaten und einen Löffel Tomatenmark dazugeben und 25 Minuten köcheln.',
          'Die Nudeln kochen und mit der Soße und geriebenem Käse servieren.',
        ],
      },
      tr: {
        title: 'Kıymalı makarna',
        steps: [
          'Doğranmış soğanı yağda yumuşat, sonra kıymayı ekleyip suyunu çekene kadar kavur.',
          'Doğranmış domates ve bir kaşık salça ekle, 25 dakika pişir.',
          'Makarnayı haşla, sos ve rendelenmiş peynirle servis et.',
        ],
      },
    },
  },
  {
    id: 'chickpea-curry',
    minutes: 30,
    ingredients: ['chickpeas', 'tomato', 'onion', 'spinach'],
    text: {
      en: {
        title: 'Chickpea and spinach curry',
        steps: [
          'Fry a chopped onion with garlic, ginger and curry powder.',
          'Add chopped tomatoes and drained chickpeas and simmer for 15 minutes.',
          'Stir in the spinach until it wilts and serve with rice or bread.',
        ],
      },
      de: {
        title: 'Kichererbsen-Spinat-Curry',
        steps: [
          'Eine gehackte Zwiebel mit Knoblauch, Ingwer und Currypulver anbraten.',
          'Gehackte Tomaten und abgetropfte Kichererbsen dazugeben und 15 Minuten köcheln.',
          'Den Spinat unterrühren, bis er zusammenfällt, und mit Reis oder Brot servieren.',
        ],
      },
      tr: {
        title: 'Ispanaklı nohut körisi',
        steps: [
          'Doğranmış soğanı sarımsak, zencefil ve köri tozuyla kavur.',
          'Doğranmış domates ve süzülmüş nohudu ekle, 15 dakika pişir.',
          'Ispanağı ekleyip sönene kadar karıştır, pilav ya da ekmekle servis et.',
        ],
      },
    },
  },
  {
    id: 'avocado-toast',
    minutes: 10,
    ingredients: ['bread', 'avocado', 'egg', 'lemon'],
    text: {
      en: {
        title: 'Avocado toast with egg',
        steps: [
          'Toast a thick slice of bread.',
          'Mash a ripe avocado with lemon juice, salt and chilli and spread it on.',
          'Top with a fried or poached egg.',
        ],
      },
      de: {
        title: 'Avocado-Toast mit Ei',
        steps: [
          'Eine dicke Scheibe Brot toasten.',
          'Eine reife Avocado mit Zitronensaft, Salz und Chili zerdrücken und darauf streichen.',
          'Mit einem Spiegelei oder pochierten Ei belegen.',
        ],
      },
      tr: {
        title: 'Yumurtalı avokado tost',
        steps: [
          'Kalın bir dilim ekmeği kızart.',
          'Olgun bir avokadoyu limon suyu, tuz ve pul biberle ezip ekmeğe sür.',
          'Üzerine sahanda ya da poşe yumurta koy.',
        ],
      },
    },
  },
  {
    id: 'zucchini-fritters',
    minutes: 25,
    ingredients: ['zucchini', 'egg', 'cheese'],
    text: {
      en: {
        title: 'Courgette fritters',
        steps: [
          'Grate 2 courgettes, salt them and squeeze out the water after 10 minutes.',
          'Mix with 2 eggs, crumbled cheese, a few spoons of flour and chopped herbs.',
          'Fry spoonfuls in hot oil for 2 to 3 minutes on each side.',
          'Serve with yoghurt.',
        ],
      },
      de: {
        title: 'Zucchinipuffer',
        steps: [
          '2 Zucchini reiben, salzen und nach 10 Minuten das Wasser ausdrücken.',
          'Mit 2 Eiern, zerbröseltem Käse, ein paar Löffeln Mehl und gehackten Kräutern mischen.',
          'Löffelweise in heißem Öl 2 bis 3 Minuten pro Seite braten.',
          'Mit Joghurt servieren.',
        ],
      },
      tr: {
        title: 'Mücver',
        steps: [
          '2 kabağı rendele, tuzla ve 10 dakika sonra suyunu sık.',
          '2 yumurta, ufalanmış beyaz peynir, birkaç kaşık un ve doğranmış yeşilliklerle karıştır.',
          'Kaşık kaşık kızgın yağda her yüzünü 2-3 dakika kızart.',
          'Yoğurtla servis et.',
        ],
      },
    },
  },
  {
    id: 'shepherds-salad',
    minutes: 10,
    ingredients: ['tomato', 'cucumber', 'pepper', 'onion', 'lemon'],
    text: {
      en: {
        title: 'Shepherd’s salad',
        steps: [
          'Dice tomatoes, cucumber, peppers and a small onion very finely.',
          'Dress with lemon juice, olive oil and salt.',
          'Add chopped parsley and serve straight away.',
        ],
      },
      de: {
        title: 'Hirtensalat',
        steps: [
          'Tomaten, Gurke, Paprika und eine kleine Zwiebel sehr fein würfeln.',
          'Mit Zitronensaft, Olivenöl und Salz anmachen.',
          'Gehackte Petersilie dazugeben und sofort servieren.',
        ],
      },
      tr: {
        title: 'Çoban salatası',
        steps: [
          'Domates, salatalık, biber ve küçük bir soğanı çok ince doğra.',
          'Limon suyu, zeytinyağı ve tuzla tatlandır.',
          'Doğranmış maydanoz ekle ve hemen servis et.',
        ],
      },
    },
  },
];
