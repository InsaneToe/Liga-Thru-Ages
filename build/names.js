/* ---------- names: real names by country, nicknames and team names by region ---------- */
const NAMES={
 nordic:{f:'Mikkel Rasmus Jonas Emil Magnus Oskar Viktor Anton Lukas Mathias Frederik Kasper Nikolaj Simon Tobias Henrik Erik Johan Axel Linus Filip Hugo Elias Oliver William Alexander Sebastian Marcus Andreas Christoffer Jesper Martin Thomas Sondre Eirik Håkon Sindre Vegard Torstein Leo',l:'Hansen Jensen Nielsen Pedersen Andersen Larsen Sørensen Rasmussen Kristensen Christensen Johansson Karlsson Nilsson Eriksson Larsson Olsson Persson Svensson Gustafsson Lindberg Lindqvist Berg Haugen Johnsen Olsen Bakken Dahl Lund Holm Strand Nyberg Ekström Sandberg Lindgren Bergström Wallin Dahlberg Engström Moen Solberg'},
 finnish:{f:'Aleksi Joonas Juho Lauri Eetu Onni Elias Leevi Niko Ville Jere Tuomas Teemu Sami Jani Mikko Antti Petteri Otto Väinö Akseli Eino Arttu Jesse Valtteri Henri Roope Santeri Kalle Matias',l:'Korhonen Virtanen Mäkinen Nieminen Mäkelä Hämäläinen Laine Heikkinen Koskinen Järvinen Lehtonen Lehtinen Saarinen Salminen Heinonen Niemi Heikkilä Kinnunen Salonen Turunen Salo Laitinen Tuominen Rantanen Karjalainen Jokinen Mattila Savolainen Lahtinen Ahonen'},
 cis:{f:'Dmitry Alexey Sergey Andrey Ivan Nikita Artem Maxim Kirill Denis Egor Mikhail Vladislav Pavel Roman Ilya Danil Timur Oleg Yaroslav Arseny Gleb Matvey Stepan Vadim Ruslan Anton Bogdan Valery Konstantin Daniil Vladimir Evgeny Fedor Grigory Leonid Semyon Taras Yuri Vitaly',l:'Ivanov Smirnov Kuznetsov Popov Vasiliev Petrov Sokolov Mikhailov Novikov Fedorov Morozov Volkov Alekseev Lebedev Semenov Egorov Pavlov Kozlov Stepanov Nikolaev Orlov Andreev Makarov Nikitin Zakharov Zaitsev Soloviev Borisov Yakovlev Grigoriev Romanov Vorobiev Sergeev Kuzmin Frolov Shevchenko Kovalenko Bondarenko Tkachenko Kravchenko'},
 kz:{f:'Abylai Aibek Arman Askar Daulet Dias Nurlan Yerlan Timur Sanzhar Alikhan Bauyrzhan Dauren Zhandos Madi Nursultan Aslan Erzhan Ruslan Damir Adil Kairat Bekzat Olzhas Temirlan',l:'Nurlanov Seitkali Abenov Omarov Zhakupov Bekov Sadykov Tokayev Aliyev Ismailov Kenzhebekov Mukhametov Akhmetov Iskakov Sultanov Baimukhanov Dzhaksybekov Zhumabayev Kassymov Yessenov Ospanov Tulegenov Amanov Beisenov Kuanyshev'},
 polish:{f:'Jakub Kacper Szymon Mateusz Filip Bartosz Michał Wiktor Paweł Kamil Dawid Krzysztof Piotr Tomasz Łukasz Adrian Patryk Marcin Damian Hubert Oskar Jan Igor Konrad Sebastian Maciej Wojciech Grzegorz Artur Rafał',l:'Nowak Kowalski Wiśniewski Wójcik Kowalczyk Kamiński Lewandowski Zieliński Szymański Woźniak Dąbrowski Kozłowski Jankowski Mazur Kwiatkowski Krawczyk Piotrowski Grabowski Nowakowski Pawłowski Michalski Adamczyk Dudek Zając Wieczorek Jabłoński Król Majewski Olszewski Jaworski'},
 french:{f:'Lucas Hugo Théo Nathan Mathis Enzo Louis Clément Maxime Antoine Alexandre Baptiste Quentin Valentin Romain Thomas Kévin Julien Adrien Nicolas Florian Dylan Kylian Rayan Mehdi Yanis Bastien Corentin Loïc Jérémy',l:'Martin Bernard Dubois Thomas Robert Richard Petit Durand Leroy Moreau Simon Laurent Lefebvre Michel Garcia David Bertrand Roux Vincent Fournier Morel Girard André Lefèvre Mercier Dupont Lambert Bonnet François Martinez'},
 german:{f:'Lukas Leon Finn Jonas Paul Felix Elias Noah Ben Luca Maximilian Niklas Tim Jan Moritz Fabian Florian Tobias Philipp Dennis Kevin Marcel Sven Dominik Julian Patrick Marvin Jannik Lennart Malte',l:'Müller Schmidt Schneider Fischer Weber Meyer Wagner Becker Schulz Hoffmann Schäfer Koch Bauer Richter Klein Wolf Schröder Neumann Schwarz Zimmermann Braun Krüger Hofmann Hartmann Lange Schmitt Werner Krause Meier Lehmann'},
 benelux:{f:'Daan Sem Lars Milan Thijs Ruben Bram Jesse Stijn Niels Joost Wouter Tom Jens Pieter Arne Wout Senne Robbe Kobe Lander Joris Maarten Bas Koen',l:'de Jong Jansen de Vries van den Berg van Dijk Bakker Visser Smit Meijer de Boer Mulder de Groot Bos Vos Peters Hendriks Peeters Janssens Maes Jacobs Willems Claes Goossens Wouters De Smet'},
 iberian:{f:'Pablo Álvaro Hugo Javier Daniel Adrián Diego Mario Sergio Iván Rubén Raúl Alejandro Marcos Víctor Jorge Óscar Gonçalo Tiago Rodrigo Diogo João Rafael Miguel Duarte Martim Afonso Tomás Bernardo Nuno',l:'García Fernández González Rodríguez López Martínez Sánchez Pérez Gómez Martín Jiménez Ruiz Hernández Díaz Moreno Muñoz Álvarez Romero Silva Santos Ferreira Pereira Oliveira Costa Rodrigues Martins Sousa Gomes Lopes Carvalho'},
 italian:{f:'Lorenzo Leonardo Francesco Alessandro Mattia Gabriele Tommaso Riccardo Edoardo Federico Andrea Matteo Davide Simone Marco Luca Giacomo Pietro Stefano Nicolò',l:'Rossi Russo Ferrari Esposito Bianchi Romano Colombo Ricci Marino Greco Bruno Gallo Conti De Luca Mancini Costa Giordano Rizzo Lombardi Moretti'},
 uk:{f:'Oliver Jack Harry George Charlie Jacob Thomas James Joshua William Alfie Callum Connor Liam Ryan Kieran Aaron Lewis Owen Rhys Ethan Jamie Nathan Sam Luke Ben Dan Tom Joe Will',l:'Smith Jones Taylor Brown Williams Wilson Johnson Davies Robinson Wright Thompson Evans Walker White Roberts Green Hall Wood Jackson Clarke Hughes Edwards Harris Lewis Turner Murphy Kelly Walsh Byrne Ryan'},
 czsk:{f:'Jakub Jan Tomáš Adam Matěj Lukáš Ondřej Vojtěch David Filip Martin Petr Marek Michal Dominik Šimon Patrik Radek Pavol Juraj Matúš Samuel Peter Erik Kristián',l:'Novák Svoboda Novotný Dvořák Černý Procházka Kučera Veselý Horák Němec Pokorný Marek Pospíšil Hájek Král Jelínek Růžička Beneš Fiala Sedláček Horváth Kováč Varga Tóth Nagy'},
 baltic:{f:'Jānis Andris Kristaps Mārtiņš Edgars Artūrs Roberts Ričards Lukas Mantas Matas Dovydas Domantas Rokas Karolis Tomas Marius Paulius Karl Kristjan Markus Rasmus Sander Robin Oskar',l:'Bērziņš Kalniņš Ozoliņš Jansons Liepiņš Krūmiņš Kazlauskas Jankauskas Petrauskas Stankevičius Vasiliauskas Žukauskas Butkus Paulauskas Urbonas Tamm Saar Sepp Mägi Kask Kukk Rebane Ilves Pärn Koppel'},
 balkan:{f:'Luka Nikola Stefan Marko Lazar Filip Aleksa Vuk Nemanja Milan Dušan Ivan Petar Mateo Josip Ante Dino Amar Emir Haris Tarik Kenan Adnan Georgi Dimitar Ivaylo Hristo Kaloyan Nikolay Andreas',l:'Jovanović Petrović Nikolić Marković Đorđević Stojanović Ilić Stanković Pavlović Milošević Horvat Kovačević Babić Marić Jurić Novak Hodžić Hadžić Delić Begić Kovač Ivanov Georgiev Dimitrov Petrov Stoyanov Todorov Papadopoulos Nikolaidis Georgiou'},
 hungarian:{f:'Bence Máté Levente Dominik Dániel Ádám Balázs Gergő Márk Tamás Péter Zoltán Krisztián Bálint Norbert Andrei Mihai Alexandru Ionuț Cristian Vlad Răzvan Florin Bogdan Darius',l:'Nagy Kovács Tóth Szabó Horváth Varga Kiss Molnár Németh Farkas Balogh Papp Lakatos Takács Juhász Popescu Ionescu Popa Dumitru Stan Stoica Gheorghe Rusu Munteanu Matei'},
 turkish:{f:'Emir Yusuf Eymen Ömer Mustafa Ahmet Mehmet Ali Burak Emre Can Kerem Arda Berk Mert Efe Kaan Barış Onur Serkan Uğur Tolga Batuhan Furkan Oğuz',l:'Yılmaz Kaya Demir Şahin Çelik Yıldız Yıldırım Öztürk Aydın Özdemir Arslan Doğan Kılıç Aslan Çetin Kara Koç Kurt Özkan Şimşek Polat Korkmaz Erdoğan Güneş Aksoy'},
 israeli:{f:'Noam Itai Omer Yonatan Daniel Ariel Eitan Amit Tal Guy Ido Lior Nadav Ron Yuval Shai Gal Ori Erez Avi',l:'Cohen Levi Mizrahi Peretz Biton Dahan Avraham Friedman Malka Azoulay Katz Yosef David Amar Ohayon Hadad Gabay Ben-David Shapiro Klein'},
 menaar:{f:'Omar Ahmed Youssef Karim Ali Hassan Mohamed Khalid Faisal Tarek Nabil Sami Hamza Bilal Rami Ziad Fares Nasser Majid Saud',l:'Haddad Khalil Mansour Nasser Saleh Farouk Hamdan Aziz Rahman Qasim Said Amin Darwish Shams Bakri Hariri Najjar Kassem Awad Sabbagh'},
 brazil:{f:'Gabriel Lucas Matheus Pedro Guilherme Rafael Felipe Gustavo Leonardo Vinícius Thiago Bruno Rodrigo Henrique Caio Murilo Enzo Davi Arthur Igor Diego Leandro Marcelo Fernando Ricardo Vitor Kauã Ryan João Otávio',l:'Silva Santos Oliveira Souza Rodrigues Ferreira Alves Pereira Lima Gomes Costa Ribeiro Martins Carvalho Almeida Lopes Soares Fernandes Vieira Barbosa Rocha Dias Nascimento Andrade Moreira Nunes Marques Machado Mendes Freitas'},
 latam:{f:'Santiago Mateo Matías Sebastián Nicolás Benjamín Tomás Joaquín Agustín Facundo Franco Lautaro Ignacio Gonzalo Martín Felipe Emiliano Diego Rodrigo Valentín Thiago Bautista Maximiliano Leonel Federico Juan Andrés Camilo Esteban Alonso',l:'González Rodríguez Gómez Fernández López Díaz Martínez Pérez García Sánchez Romero Sosa Torres Álvarez Ruiz Ramírez Flores Benítez Acosta Medina Herrera Aguirre Castro Rojas Vargas Muñoz Morales Ortiz Silva Núñez'},
 namerica:{f:'Ethan Jacob Tyler Brandon Austin Kyle Dylan Logan Hunter Cody Jordan Justin Zachary Nathan Mason Caleb Connor Trevor Garrett Bryce Chase Colton Spencer Derek Shane Travis Blake Jared Marcus Devin',l:'Smith Johnson Williams Brown Jones Miller Davis Wilson Anderson Taylor Thomas Moore Martin Jackson Thompson White Harris Clark Lewis Robinson Walker Young Allen King Wright Scott Hill Green Adams Baker'},
 chinese:{f:'Hao Jun Wei Lei Tao Yang Peng Chao Bo Jie Kai Long Rui Xin Yu Zhen Feng Hui Ming Qiang Bin Cheng Gang Hang Yi Zhi Xu Ze Han Jia',l:'Wang Li Zhang Liu Chen Yang Huang Zhao Wu Zhou Xu Sun Ma Zhu Hu Guo He Gao Lin Luo Zheng Liang Xie Song Tang Han Feng Deng Cao Peng'},
 mongolian:{f:'Bat-Erdene Temuulen Enkhbold Ganbaatar Munkh-Orgil Tuguldur Anar Bilguun Erdenebat Khuslen Nomin-Erdene Sukhbaatar Zorigt Batbayar Ochir Tsogt Altangerel Dulguun Gantulga Bayarsaikhan',l:'Batbold Ganzorig Erdenechimeg Tsogtbaatar Enkhtuvshin Bat-Ochir Dorjsuren Purevdorj Sukhbat Altankhuyag Byambadorj Davaajav Gombosuren Luvsandorj Namsrai Otgonbayar Sainbayar Tumurbaatar Yondon Zandan'},
 korean:{f:'Min-jun Seo-jun Do-yun Ye-jun Si-woo Ha-jun Ji-ho Joo-won Hyun-woo Ji-hoon Dong-hyun Sung-min Jae-won Tae-yang Kyung-ho Seung-hoon Woo-jin Jun-seo Min-ho Dae-sung',l:'Kim Lee Park Choi Jung Kang Cho Yoon Jang Lim Han Oh Seo Shin Kwon Hwang Ahn Song Jeon Hong'},
 japanese:{f:'Haruto Yuto Sota Yuki Hayato Haruki Ryusei Kota Sora Riku Kaito Takumi Ren Daiki Shota Kenta Naoki Ryota Yusuke Tatsuya',l:'Sato Suzuki Takahashi Tanaka Watanabe Ito Yamamoto Nakamura Kobayashi Kato Yoshida Yamada Sasaki Yamaguchi Matsumoto Inoue Kimura Hayashi Shimizu Mori'},
 sea:{f:'Rizky Fajar Bagas Dimas Arief Andi Putra Reza Kevin Jayson Mark Paolo Carlo Miguel Minh Huy Khoa Tuan Nam Anh Somchai Krit Nattapong Arif Hafiz Danial Irfan Wei Jun Darren',l:'Pratama Saputra Wijaya Santoso Hidayat Nugroho Kurniawan Setiawan Reyes Santos Cruz Bautista Garcia Mendoza Nguyen Tran Le Pham Hoang Vu Phan Srisuk Chaiyaphum Rahman Ismail Abdullah Tan Lim Ng'},
 southasia:{f:'Aarav Arjun Rohan Karan Aditya Rahul Vikram Siddharth Ishaan Kabir Ayaan Dev Nikhil Pranav Varun Imran Bilal Hassan Zain Usman',l:'Sharma Verma Patel Singh Kumar Gupta Mehta Reddy Iyer Nair Joshi Chopra Malhotra Kapoor Khan Ahmed Hussain Raza Qureshi Siddiqui'},
 central:{f:'Bobur Jasur Sardor Aziz Rustam Farrukh Dilshod Sherzod Timur Ulugbek Aibek Bakyt Nurbek Emil Daniyar',l:'Karimov Rakhimov Yusupov Tursunov Nazarov Abdullaev Mirzaev Sharipov Usmonov Kadyrov Akmatov Toktogulov Asanov Osmonov Mamatov'},
 oceania:{f:'Jack Oliver William Noah Thomas Lachlan Riley Cooper Hamish Liam Mitchell Jayden Brodie Kai Tane Nikau Ari Bailey Flynn Angus Callum Josh Harrison Archer Toby',l:'Smith Jones Williams Brown Wilson Taylor Johnson White Martin Anderson Thompson Nguyen Thomas Walker Harris Lee Ryan Robinson Kelly King Ngata Parata Walsh Murray Campbell'},
 african:{f:'Thabo Sipho Kagiso Lwazi Musa Tumelo Bongani Neo Kyle Jason Chinedu Emeka Tunde Kwame Kofi Ade Brian Kevin Dennis Samuel',l:'Nkosi Dlamini Ndlovu Khumalo Mokoena Botha Venter Pretorius Naidoo Okafor Adeyemi Mensah Otieno Kamau Mwangi Ochieng Smith Coetzee Mahlangu Mabaso'},
};
const NAME_GROUP={dk:'nordic',se:'nordic',no:'nordic',is:'nordic',fo:'nordic',fi:'finnish',ru:'cis',ua:'cis',by:'cis',md:'cis',kz:'kz',kg:'central',uz:'central',tj:'central',tm:'central',
 pl:'polish',fr:'french',be:'benelux',lu:'french',ch:'german',de:'german',at:'german',nl:'benelux',es:'iberian',pt:'iberian',ad:'iberian',it:'italian',mt:'italian',gb:'uk',ie:'uk',
 cz:'czsk',sk:'czsk',lv:'baltic',lt:'baltic',ee:'baltic',rs:'balkan',hr:'balkan',ba:'balkan',me:'balkan',mk:'balkan',si:'balkan',xk:'balkan',al:'balkan',bg:'balkan',gr:'balkan',cy:'balkan',
 hu:'hungarian',ro:'hungarian',tr:'turkish',az:'turkish',ge:'cis',am:'cis',il:'israeli',sa:'menaar',ae:'menaar',qa:'menaar',kw:'menaar',jo:'menaar',lb:'menaar',eg:'menaar',ma:'menaar',dz:'menaar',tn:'menaar',
 br:'brazil',ar:'latam',cl:'latam',uy:'latam',pe:'latam',co:'latam',ve:'latam',ec:'latam',bo:'latam',py:'latam',mx:'latam',cr:'latam',gt:'latam',pa:'latam',do:'latam',pr:'latam',
 us:'namerica',ca:'namerica',jm:'namerica',tt:'namerica',cn:'chinese',hk:'chinese',tw:'chinese',mo:'chinese',sg:'sea',mn:'mongolian',kr:'korean',jp:'japanese',
 id:'sea',ph:'sea',vn:'sea',th:'sea',my:'sea',in:'southasia',pk:'southasia',bd:'southasia',lk:'southasia',np:'southasia',ir:'menaar',
 au:'oceania',nz:'oceania',fj:'oceania',pg:'oceania',za:'african',ng:'african',ke:'african'};
const NL={};for(const k in NAMES)NL[k]={f:NAMES[k].f.split(' '),l:NAMES[k].l.split(' ')};
// a few multi-word surnames ("de Jong", "van den Berg") are joined back together
NL.benelux.l=['de Jong','Jansen','de Vries','van den Berg','van Dijk','Bakker','Visser','Smit','Meijer','de Boer','Mulder','de Groot','Bos','Vos','Peters','Hendriks','Peeters','Janssens','Maes','Jacobs','Willems','Claes','Goossens','Wouters','De Smet'];
function realName(country){const g=NL[NAME_GROUP[lc(country)]||'uk'];return pick(g.f)+' '+pick(g.l);}

// nickname flavour by name group: words, suffixes and sound patterns that fit the scene there
const NICKW={
 base:'frost viper ghost blaze shade storm raven echo pulse drift spark static nova flux vortex rift onyx cobalt ember fang hex jinx karma lynx mojo nexus orbit prism quake rogue sable talon umbra vex wraith zen axel bolt crux dusk flare glitch havoc ion jolt kite lumen mantis nyx oath pyre quill rune scythe thorn volt wisp yeti zest apex brisk cipher dash fable gust hush index jade keen lark mint nimbus omen pixel quartz relic sonic tempo unit valor wick xeno yonder zero',
 nordic:'fjord troll rune frej loke tor odin njord skald draug ulv björn ravn storm frost vind hagl mjød sne is jarl berserk skov elg los sild',
 finnish:'sisu karhu susi lumi pakkas myrsky routa tuli kivi revontuli sauna salama hirvi kettu ilves',
 cis:'medved volk zver tigr sokol grom buran vihr strela pulya ten molot klinok chort leshiy bes zmei sneg moroz kot drakon',
 polish:'wilk orzel sokol bies grom ogien szpon kruk lis dzik mlot zbroja smok',
 french:'loup renard eclair orage fantome ombre lame foudre mistral corbeau sanglier hibou',
 german:'wolf adler blitz donner eisen schatten falke sturm nebel hammer jaeger fuchs',
 iberian:'lobo toro rayo sombra fuego halcon tormenta zorro cuervo diablo trueno',
 brazil:'onca saci tatu boto guara arara caju fera zica brabo mito craque raio bala',
 latam:'condor puma jaguar lobo tormenta rayo coyote halcon diablo fuego toro',
 namerica:'maverick outlaw ranger rebel bandit cowboy hustler sniper ace jester titan bishop',
 chinese:'long hu feng lei xiao shen huo yun bing ying jian mo tian xing',
 mongolian:'tengri khan steppe chono burged arslan baatar mergen temur ulaan',
 korean:'horang yong bit bul baram byeol sseul han',
 japanese:'kitsune oni ronin kaze yami kumo raijin tora sora hayabusa kage',
 sea:'garuda naga komodo harimau rajawali bayu langit petir api kilat',
 oceania:'dingo croc taipan reef kiwi tui kea roo bushie larrikin',
 african:'impala simba ngonyama tau mamba rhino kudu duma',
};
const NICKSUF={base:',,,,,x,z,o,y,er,ix,ic,ex,ah,ie',brazil:',,,zera,inho,zin,ao,ito,era,ola',latam:',,,ito,azo,on,ero',cis:',,,ov,ik,ka,ich,yan,ok',polish:',,,ek,ski,ka,ix',nordic:',,,en,ur,ir,sen',finnish:',,,nen,ri,io',korean:',,,ie,ah',japanese:',,,san,ru,ki',chinese:',,,er,ge,zi',sea:',,,zz,yy',oceania:',,,o,zza,y'};
const SYLS={base:'ka ri zo ve ny lo ma xi ta fe ru do qu be sa li no ky ze ra mo',cis:'sh ko va ro zh ni ma de ka ly gr bo ty se le vi',brazil:'zi ca la mo fe ju ra lu ti go ne bi',chinese:'xi lo zh ya mi su ha qi bo',korean:'ha jo mi su yo ri na',japanese:'ka to ri mi yu sa ke na ro'};
const leet=w=>w.replace(/o/,()=>Math.random()<.5?'0':'o').replace(/e/,()=>Math.random()<.3?'3':'e').replace(/i/,()=>Math.random()<.25?'1':'i');
const caseStyle=w=>{const r=Math.random();return r<.5?w.toLowerCase():r<.9||w.length>5?w[0].toUpperCase()+w.slice(1).toLowerCase():w.toUpperCase();};
function nickFor(country,realname){
 const g=NAME_GROUP[lc(country)]||'base',words=(NICKW[g]||'').split(' ').filter(Boolean),base=NICKW.base.split(' '),suf=(NICKSUF[g]||NICKSUF.base).split(','),sy=(SYLS[g]||SYLS.base).split(' ');
 const r=Math.random();let n;
 if(r<.30&&words.length)n=pick(words)+pick(suf);
 else if(r<.55)n=pick(base)+pick(suf);
 else if(r<.75&&realname){const[f,l]=realname.split(' ');const fx=f.normalize('NFD').replace(/[^\w]/g,'').toLowerCase(),lx=(l||'').normalize('NFD').replace(/[^\w]/g,'').toLowerCase();
  n=pick([fx.slice(0,Math.max(3,Math.ceil(fx.length*.7))),fx.slice(0,2)+lx.slice(0,3),lx.slice(0,5),fx[0]+lx.slice(0,5),fx.slice(0,4)+pick(suf)]);}
 else n=pick(sy)+pick(sy)+pick(suf);
 n=String(n||'player').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Za-z0-9]/g,'');
 if(n.length<3)n+=pick(sy);if(Math.random()<.18)n=leet(n);if(Math.random()<.08)n+=pick(['1','7','9','x','']);
 return caseStyle(n.slice(0,12));
}
function uniqueNick(country,realname){const used=new Set(S.players.map(p=>lc(p.nick)));for(let i=0;i<400;i++){const n=nickFor(country,realname);if(n.length>=3&&!used.has(lc(n)))return n;}
 for(let i=2;;i++){const n=nickFor(country,realname)+i;if(!used.has(lc(n)))return n;}}

// team names by region: local words, combinations and suffixes
const TEAMW={
 Europe:{a:'Iron Nordic Black Silent Royal Crimson Frozen Wild Golden Steel Grey Eternal Hollow Savage Northern Baltic Alpine Midnight Phantom Rogue Ancient Scarlet Obsidian Ivory Winter Burning Storm Shadow Stone Amber Lunar Solar Arctic Velvet Imperial Atlas Cobalt Emerald Onyx',
  n:'Wolves Ravens Vikings Lions Knights Hussars Falcons Bears Legion Order Guard Bastion Covenant Monarchs Spartans Titans Ronin Wardens Lancers Templars Druids Jesters Hounds Serpents Stags Owls Foxes Vultures Crows Huntsmen Corsairs Paladins Reapers Sentinels Barons Dukes Wyverns Gryphons Kraken',
  w:'Nordavind Eisenwolf Valkyr Drakkar Sokol Vityaz Bogatyr Zenit Akropolis Fenrir Mjolnir Ragnarok Yggdrasil Skadi Valhalla Odessa Kraków Lumen Aurora Rubicon Oblivion Asgard Valor Nemesis Sentinel Bastille Tundra Kosmos Sputnik Polaris Fjell Svea Baltika Karpaty Danube Pegasus Orion Helios Spartak Dinamo',
  s:',,,, Esports, Gaming, GG, e-Sports, Club, Team, Esport'},
 Americas:{a:'Lone_Star Golden Pacific Atlantic Rocky Desert Thunder Liberty Rebel Wild Iron Electric Neon Southern Northern Coastal Crimson Midnight Brazilian Andean Amazon Tropical Silver Royal Savage Patriot Blazing',
  n:'Outlaws Rangers Mustangs Coyotes Rebels Hurricanes Raptors Vipers Cobras Pumas Condors Jaguars Bulls Hawks Eagles Sharks Gators Bandits Cowboys Pirates Smugglers Phantoms Wolves Owls Panthers Spartans Titans Scorpions Grizzlies Rattlers',
  w:'Furacão Onça Tupã Guará Carcará Saci Boto Arara Capivara Pantanal Cangaço Sertão Trovão Malandros Lobos Cóndor Tormenta Halcones Jaguares Tiburones Toros Fuego Diablos Aztecas Mayas Andes Patagonia Pampa Sierra Calavera Libertad Liberty Frontier Manifest Brooklyn Bayou Mojave Sequoia Yukon Ozark',
  s:',,,, Gaming, Esports, GG, e-Sports, Club, Team'},
 Asia:{a:'Jade Golden Eternal Blue Crimson Silver Rising Silent Thunder Imperial Lotus Monsoon Typhoon Celestial Mystic Azure Scarlet Iron Neon Steppe Northern Eastern Southern',
  n:'Dragons Tigers Phoenix Cranes Pandas Samurai Shoguns Ninjas Khans Horsemen Eagles Wolves Lotus Monks Warriors Serpents Koi Foxes Leopards Elephants Rhinos Cobras Falcons',
  w:'Tengri Khan Steppe Sakura Komodo Garuda Naga Mekong Himalaya Gobi Altai Orkhon Huns Shogun Bushido Kitsune Raijin Hanuman Rajawali Harimau Taiga Baikal Chinggis Tumen Kunlun Hanzi Seoul Busan Ryu Hwarang Joseon',
  s:',,,, Esports, Gaming, GG, Club, e-Sports'},
 Oceania:{a:'Southern Outback Coral Golden Coastal Blue Red Wild Desert Tasman Pacific Island Harbour Sandstone Eucalyptus Bushfire Cyclone',
  n:'Dingoes Kookaburras Crocs Taipans Kiwis Wallabies Sharks Magpies Cockatoos Koalas Wombats Emus Platypi Stingrays Tuataras Albatrosses',
  w:'Southern_Cross Outback Reef Tasman Uluru Kakadu Boomerang Larrikins Billabong Bunyip Kiwi Aotearoa Taniwha Haka Pōhutukawa Brumby Swagman',
  s:',,,, Esports, Gaming, GG, Club'},
};
function teamNameFor(region){
 const T=TEAMW[region]||TEAMW.Europe,A=T.a.split(' '),N=T.n.split(' '),W=T.w.split(' '),S_=T.s.split(',');const r=Math.random();
 let n=r<.4?pick(A)+' '+pick(N):r<.75?pick(W)+pick(S_):r<.9?pick(W)+' '+pick(N):pick(A)+' '+pick(W);
 return n.replace(/_/g,' ').replace(/\s+/g,' ').trim();
}
function uniqueTeamName(region){const used=new Set(S.teams.map(t=>lc(t.name)));for(let i=0;i<500;i++){const n=teamNameFor(region);if(!used.has(lc(n)))return n;}
 for(let i=2;;i++){const n=teamNameFor(region)+' '+['II','III','IV','V','VI','VII'][i%6]+(i>7?i:'');if(!used.has(lc(n)))return n;}}
function uniqueTag(name){const used=new Set(S.teams.map(t=>(t.tag||'').toUpperCase()));const ws=name.replace(/[^\p{L}\p{N} ]/gu,'').split(/\s+/).filter(Boolean);
 const cands=[ws.map(w=>w[0]).join(''),ws[0].slice(0,3),ws[0].slice(0,2)+(ws[1]||'X')[0],ws[0].slice(0,4)].map(x=>x.toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g,'').slice(0,4)).filter(x=>x.length>=2);
 for(const c of cands)if(!used.has(c))return c;for(let i=2;;i++){const c=cands[0].slice(0,3)+i;if(!used.has(c))return c;}}
