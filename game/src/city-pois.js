// Oberpfalz Ride – Stadtplan Neumarkt i.d.OPf. rund um die Schützenstraße 8 (Start).
// Erzeugt aus OpenStreetMap-Daten mit tools/build-neumarkt.mjs. Kartendaten © OpenStreetMap-Mitwirkende (ODbL 1.0).
// Nullpunkt (0,0) = Schützenstraße 8. x zeigt nach Osten, z nach Süden. Einheit: Meter.
// Kompaktformat: Zeilen mit ~ getrennt, Grundrisse als Delta-Kette. Entpackt wird in world-util.js (decodeCity).
export const RAW_POIS = `
-56~-481~s~Münster St. Johannes
-115~-552~s~Schreiberhaus
332~-684~s~Museum Lothar Fischer
149~-598~s~Reitstadel
211~-585~s~Hofkirche
204~-650~s~Pfalzgrafenschloß
298~-499~s~Christuskirche
258~-695~s~Pilsach-Leitgraben
224~58~p~Eichelgarten
376~-805~s~Pilsach-Leitgraben
-550~-23~s~Ludwig-Donau-Main-Kanal
-529~-279~s~Ludwig-Donau-Main-Kanal
6~-712~s~Pilsach-Leitgraben
-38~-710~s~Pilsach-Leitgraben
-76~-708~s~Pilsach-Leitgraben
-102~-728~s~Pilsach-Leitgraben
-326~-906~s~Pilsach-Leitgraben
-82~179~l~Postbank
-412~-906~s~Ludwig-Donau-Main-Kanal
-370~-962~s~Ludwig-Donau-Main-Kanal
-476~-788~s~Ludwig-Donau-Main-Kanal
-501~-642~s~Ludwig-Donau-Main-Kanal
-540~-546~p~Park de Issoire
450~-1005~e~Posseidon
503~-967~l~Sparkasse
260~-840~e~L'Osteria
34~-691~s~Untere Kaserne
-35~-702~e~Zentral
7~-695~s~Schuldturm
-78~-718~e~Unterer Ganskeller
100~-672~s~Obere Kaserne
37~-199~s~Pulverturm
-124~-321~s~Stadtmuseum
-11~-281~e~Hotel Mehl
124~-172~e~Oberer Ganskeller
191~-209~l~Sparkasse
84~-416~h~Stadthotel Neumarkt Mitte
254~-363~s~Neumarkter Brauereimuseum
249~-542~s~Klostertor
193~409~e~The Cattle Shed
-24~498~p~Tanzcentrum Neumarkt
334~-408~p~Weißenfeldplatz
277~-272~p~Ludwigshain
252~-555~s~Gimplturm
-33~-181~p~Stadtgraben
-135~-762~s~Pilsach-Leitgraben
-124~-749~s~Pilsach-Leitgraben
54~-831~e~Pizza 1
58~105~s~Bayerisches Metzgereimuseum
-217~365~e~Cafeteria Da Mimmo
-507~-554~s~Ludwig-Donau-Main-Kanal
-159~-784~s~Pilsach-Leitgraben
-196~-813~s~Pilsach-Leitgraben
-180~-801~s~Pilsach-Leitgraben
-175~-796~s~Pilsach-Leitgraben
-186~-805~s~Pilsach-Leitgraben
-191~-809~s~Pilsach-Leitgraben
-241~-845~s~Pilsach-Leitgraben
13~11~e~CAN's Lokanta
35~113~h~Wittmann°s
214~46~s~Kriegerdenkmal
492~-926~s~Pilsach-Leitgraben
521~-953~s~Pilsach-Leitgraben
143~234~s~Museum für historische Maybach-Fahrzeuge
234~-683~p~Stadtpark
267~-844~s~Die Papierfabrik
255~-350~s~Bertleinsturm
-13~295~u~Busbahnhof Neumarkt
-370~-935~s~Pilsach-Leitgraben
54~-714~s~Pilsach-Leitgraben
-384~-944~s~Ludwig-Donau-Main-Kanal
444~-882~s~Pilsach-Leitgraben
-58~-709~s~Pilsach-Leitgraben
-379~-950~s~Ludwig-Donau-Main-Kanal
-358~-978~s~Ludwig-Donau-Main-Kanal
-503~-608~s~Ludwig-Donau-Main-Kanal
-114~249~b~Neumarkt (Oberpf)
11~-139~l~Löwen-Apotheke
316~-152~l~Wildbadapotheke
64~-327~h~Hotel Lehmeier
55~-350~e~Wittl
17~-444~e~Eiscafe Veneto
-37~-578~e~Pepe
-20~-665~e~Düring
-27~-554~e~Gasthaus Ehrnsberger
73~-50~h~Hotelgasthof Dietmayr
608~-613~e~Freibad-Cafe
312~-654~e~Aura Parkcafé
-323~-475~e~W1
-157~-392~e~Spices
-126~-416~e~Das Stehcafe
128~-224~e~Der Bäcker Feihl
154~-249~e~Plank
-6~-684~e~Mash
-50~-74~e~Kult
379~-353~s~Kriegerdenkmal
-78~-243~e~Tattoria Trulli
58~-343~l~Rathaus-Apotheke
21~-435~e~Kochlöffel
23~-430~e~Eiscafe Lorenzo
41~-498~e~Café am Rathaus
-42~-589~e~Eiscafe PrimaVera
13~-575~l~Raiffeisenbank
124~-302~l~HypoVereinsbank
127~-194~e~Nudeltreff Hans Kuhn
104~-111~l~Klosterapotheke
268~-653~p~Wasserspielplatz
-27~-430~e~Buon Italia
119~-63~l~Deutsche Bank
88~-284~e~Ten-Doori
160~-323~e~Bistro Musicland
147~-316~e~Kebab-Treff
137~-409~e~Delphi
181~-523~e~Via Christina
26~108~e~Meisterstück
7~-691~s~Schuldturm
177~-133~s~Theo-Betz-Denkmal
320~-409~s~Max-Joseph-Denkmal
-588~-427~e~G6
252~-366~e~Moosbüffel
125~-442~e~Venezia
-71~-654~e~Bistro Besi
138~-208~e~Ekler's Döner & Pizza
149~-111~s~Zerstörung Neumarkts 1945
158~-31~e~Gasthaus Kaiser
-211~-299~s~Mahnmal für die ermordeten jüdischen Bürger Neumarkts
-56~-894~e~Thai Gourmet
-56~-840~e~efendi
-12~-751~e~Pizzeria Restaurant Orllati
127~-73~e~Eiscafe Marino
70~10~s~Kurt Baruch
69~9~s~Hermann Baruch
70~9~s~Helene Henriette Baruch
333~-15~e~Linh's Sushi and Vietnamese Cuisine
450~237~e~Coconut Sushi Bar
283~30~e~Petit four Esszimmer
325~5~e~Khao Thai
335~10~e~Kroatischer Kulturverein
355~-163~l~VR Bank
409~-114~l~Löwen Apotheke
208~-364~e~Masala
153~-239~e~Hans Krauß Bratwursthaus
256~-353~e~Neumarkter Bräustübl
170~190~e~W3 - Lounge & Restaurant
30~101~e~Corner
144~-101~e~Balkan Spezialitäten Sofie
638~-317~e~Pizza Eri
507~-326~e~Pizza Service Orllati
26~-142~l~Oberbank
-53~156~e~Taormina
96~-339~s~Walter Haas
96~-339~s~Ernest Haas
96~-340~s~Ilse Haas
96~-339~s~Frieda Haas
96~-340~s~Semi Haas
127~-233~s~Max Hahn
127~-233~s~Anneliese Hahn
127~-232~s~Edith Regina Hahn
127~-233~s~Julius Hahn
127~-232~s~Emanuel Hahn
10~-201~e~Immergrün
16~75~s~Rosa Landecker
16~75~s~Justin Landecker
15~76~s~Selma Hutzler
15~76~s~Berthold Landecker
15~75~s~Karolina Landecker
15~76~s~Ludwig Landecker
88~-25~s~Adelheid Lotte Archenhold
89~-25~s~Kurt Fliezer Neustädter
89~-25~s~Kathi Neustädter
89~-25~s~Jakob Hirsch Neustädter
-15~132~s~Mina Fleischer
-15~132~s~Martin Landecker
-15~132~s~Leonhard Landecker
-15~132~s~Sophie Landecker
-104~130~s~Albert Haas
-104~130~s~Seligmann Haas
-104~130~s~Rosa Löw
-104~130~s~Leopold 'Louis' Löw
-43~80~s~Nanni Grünthal
-43~80~s~Mina Neustädter
-43~80~s~Julius Neustädter
227~-532~e~Hacimurat
-136~-818~h~Park Inn by Radisson Neumarkt
188~-115~s~Theo-Betz-Platz
183~-160~s~Theo-Betz-Platz
241~-826~s~Mühlsteine
-563~-489~s~Park de Issoire
-530~-616~s~Park de Issoire
-532~-628~s~Städtepartnerschaft Issoire
108~-256~e~Gervintea
22~115~e~52°
288~-496~s~Christuskirche
53~-687~s~Ehemalige königliche bayerische Kaserne
80~-682~s~Ehemalige königliche bayerische Kaserne
390~-962~e~China Restaurant Tang
-120~-552~s~Chevauleger Eskadron Neumarkt
127~-542~e~Cocoon
-93~-511~e~Tim Tim Pizzeria & Espresso-Bar
-128~-399~s~ehemalige Synagoge
-54~-680~s~Stadtwappen
-52~-676~s~Unteres Tor
117~-540~e~Der Kaffeeladen
-157~324~s~Eppelein-Denkmal
2~-499~s~Rathaus
169~-203~s~Oberes Tor
99~-539~e~GenussECKE
-3~-615~e~Eisboutique by Lorenzo
-409~-909~s~Kanalhafen Neumarkt
-508~-322~s~Treidelstein 68
82~-591~s~Hutmachergasse
170~-590~s~Historischer Reitstadel
189~-576~s~Hofkirche
192~-630~s~Pfalzgrafenschloß
-231~226~e~Hallo Imbiss
79~19~l~Commerzbank
`.trim().split(String.fromCharCode(10));
export const RAW_RAILS = `
@PE@ZE@JE@Ku
@In@I7@A8@As
@A8@Asie
@IJ@Eb@A6s
@Tk@TE@DC@DI@CC@Ck
@LT@Ov@A7@Ar
@A7@Ar@C3@Br
@BI@BC@A-@A8@Is@KQ
@BC@Bs@DE@DO
@Ce@Di@CI@Ck
@Av@BL@Aw@BM
@CB@CD@ES@F-@D0@Ei@Bk@BW
@A1@BX@BK@BG
@C4@Dc@CC@Cg
@Ne@PK@A2@A6
00@Ak@Au6c
@Br@BB@Be@B8
y@Brt@Az@BR@C3
@B8@Do79
@Jb@MH@C9@Df
@M1@K_@Bm@A6@B8@BW
@WE@V8@A4@BM
@P9@RB@Do@FK@E-@F6@A-@A4
@Qe@SO@DN@Df
@Or@QT@Bb@Bx
@Hy@KC@Aw@Am
@Ga@FG@JN@K7
@NR@Nr@Bw@Cm
@OS@O4@A_@BL
@Nr@PL22
@BJ@CH@Ee@FQ
@Bq@Bs@An@At
@Dj@Cx@A6@BC@A0@BU
@EO@GI@EW@FG@Bi@Bg
@FP@Hz@BO@BA@Bu@By
@HC@IW@HC@IQ
@BZz@EO@FA@DO@DK
@Bp@EB@BH@BT@BH@BH@B5@Bp
@A0@Cy@Ds@Ea@Fc@Fw
@Iv@JD@Dd@Bz
@Dj@Br@Dk@Bs
@Dk@Bs@Cw@Bo
@CO@Bw@BC@A0
@BC@A0@Am@Ak
@DR@Cv@Dv@Bx
@Nq@N6@Dc@EA@DY@Dk
@G0@Hk@BI@BW
@FV@EV@B8@Bi
@G6@Fs@Cp@DJ
@C9@Dn@Ax@BL@BF@CH@Bp@CZ
@K7@Lh@C6@Da
@Lp@JJ@CQ@BM
dh@Arj
@YA@Ww@BL@Bx
@CV@Bj@CU@Cg
@A1@Av@A2@Aw
`.trim().split(String.fromCharCode(10));
export const RAW_WATERS = `
c~Ludwig-Donau-Main-Kanal~@Sr@fzh@DS
c~Ludwig-Donau-Main-Kanal~@BV@QO1@BW
c~Ludwig-Donau-Main-Kanal~g@Dhf@Di
c~Ludwig-Donau-Main-Kanal~@A0@JZ@Ap@H8
c~Ludwig-Donau-Main-Kanal~@Ap@H89@Be
s~Schwarzach~@B3@J743@Ao@A9@Aq@DRc7m8
c~Ludwig-Donau-Main-Kanal~@Bc@QS@Bb@RW
s~~@Zw@Vv9b6n
c~Ludwig-Donau-Main-Kanal~@Ud@JT@Br@CU
c~Ludwig-Donau-Main-Kanal~inmt
c~Ludwig-Donau-Main-Kanal~@B9@Cs@A7@BQl@Awh@BMj@DK
c~Ludwig-Donau-Main-Kanal~@B3@GW7@Bg
s~~@X-621
s~~216f
c~Ludwig-Donau-Main-Kanal~@TZ@KDu@Av
c~Ludwig-Donau-Main-Kanal~@Ev@MIb@Cu
s~Moosbach~@Bx@ms@A2@NF
s~Moosbach~@A2@NF2p
s~Moosbach~2pq@FN
s~Moosbach~q@FN@Ax@BN
s~Moosbach~@Ax@BNd1
s~~@ZY@UT0p
c~Ludwig-Donau-Main-Kanal~@UX@JN45
c~Ludwig-Donau-Main-Kanal~45eh
c~Ludwig-Donau-Main-Kanal~@Ak@Avqv
s~Schwarzach~@Fd@LU@BIk
c~Ludwig-Donau-Main-Kanal~@BKj1@Ao
`.trim().split(String.fromCharCode(10));
