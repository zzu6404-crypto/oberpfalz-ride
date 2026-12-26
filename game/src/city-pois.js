// Oberpfalz Ride – Stadtplan Neumarkt i.d.OPf. rund um die Schützenstraße 8 (Start).
// Erzeugt aus OpenStreetMap-Daten mit tools/build-neumarkt.mjs. Kartendaten © OpenStreetMap-Mitwirkende (ODbL 1.0).
// Nullpunkt (0,0) = Schützenstraße 8. x zeigt nach Osten, z nach Süden. Einheit: Meter.
// Kompaktformat: Zeilen mit ~ getrennt, Grundrisse als Delta-Kette. Entpackt wird in world-util.js (decodeCity).
export const RAW_POIS = `
11~-139~l~Löwen-Apotheke
316~-152~l~Wildbadapotheke
64~-327~h~Hotel Lehmeier
55~-350~e~Wittl
17~-444~e~Eiscafe Veneto
-37~-578~e~Pepe
-27~-554~e~Gasthaus Ehrnsberger
73~-50~h~Hotelgasthof Dietmayr
608~-613~e~Freibad-Cafe
-323~-475~e~W1
-157~-392~e~Spices
-126~-416~e~Das Stehcafe
128~-224~e~Der Bäcker Feihl
154~-249~e~Plank
-50~-74~e~Kult
379~-353~s~Kriegerdenkmal
-78~-243~e~Tattoria Trulli
58~-343~l~Rathaus-Apotheke
23~-430~e~Eiscafe Lorenzo
41~-498~e~Café am Rathaus
-42~-589~e~Eiscafe PrimaVera
13~-575~l~Raiffeisenbank
124~-302~l~HypoVereinsbank
127~-194~e~Nudeltreff Hans Kuhn
104~-111~l~Klosterapotheke
-27~-430~e~Buon Italia
119~-63~l~Deutsche Bank
88~-284~e~Ten-Doori
160~-323~e~Bistro Musicland
137~-409~e~Delphi
181~-523~e~Via Christina
26~108~e~Meisterstück
177~-133~s~Theo-Betz-Denkmal
320~-409~s~Max-Joseph-Denkmal
-588~-427~e~G6
252~-366~e~Moosbüffel
125~-442~e~Venezia
149~-111~s~Zerstörung Neumarkts 1945
158~-31~e~Gasthaus Kaiser
-211~-299~s~Mahnmal für die ermordeten jüdischen Bürger Neumarkts
70~10~s~Kurt Baruch
69~9~s~Hermann Baruch
70~9~s~Helene Henriette Baruch
333~-15~e~Linh's Sushi and Vietnamese Cuisine
450~237~e~Coconut Sushi Bar
283~30~e~Petit four Esszimmer
325~5~e~Khao Thai
335~10~e~Kroatischer Kulturverein
355~-163~l~VR Bank
208~-364~e~Masala
256~-353~e~Neumarkter Bräustübl
170~190~e~W3 - Lounge & Restaurant
30~101~e~Corner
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
188~-115~s~Theo-Betz-Platz
183~-160~s~Theo-Betz-Platz
-563~-489~s~Park de Issoire
-530~-616~s~Park de Issoire
-532~-628~s~Städtepartnerschaft Issoire
108~-256~e~Gervintea
22~115~e~52°
288~-496~s~Christuskirche
-120~-552~s~Chevauleger Eskadron Neumarkt
127~-542~e~Cocoon
-93~-511~e~Tim Tim Pizzeria & Espresso-Bar
-128~-399~s~ehemalige Synagoge
37~-202~s~Pulverturm
117~-540~e~Der Kaffeeladen
-157~324~s~Eppelein-Denkmal
2~-499~s~Rathaus
169~-203~s~Oberes Tor
99~-539~e~GenussECKE
-3~-615~e~Eisboutique by Lorenzo
252~-554~s~Gimplturm
-508~-322~s~Treidelstein 68
82~-591~s~Hutmachergasse
170~-590~s~Historischer Reitstadel
189~-576~s~Hofkirche
192~-630~s~Pfalzgrafenschloß
79~19~l~Commerzbank
-56~-481~s~Münster St. Johannes
-115~-552~s~Schreiberhaus
149~-598~s~Reitstadel
211~-585~s~Hofkirche
298~-499~s~Christuskirche
224~58~p~Eichelgarten
-550~-23~s~Ludwig-Donau-Main-Kanal
-529~-279~s~Ludwig-Donau-Main-Kanal
-82~179~l~Postbank
-540~-546~p~Park de Issoire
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
-33~-181~p~Stadtgraben
58~105~s~Bayerisches Metzgereimuseum
-217~365~e~Cafeteria Da Mimmo
-507~-554~s~Ludwig-Donau-Main-Kanal
35~113~h~Wittmann°s
214~46~s~Kriegerdenkmal
143~234~s~Museum für historische Maybach-Fahrzeuge
255~-350~s~Bertleinsturm
-13~295~u~Busbahnhof Neumarkt
-503~-608~s~Ludwig-Donau-Main-Kanal
-114~249~b~Neumarkt (Oberpf)
`.trim().split(String.fromCharCode(10));
export const RAW_RAILS = `
@PE@ZE@JE@Ku
@In@I7@A8@As
@A8@Asie
@Jt@FLyg
yg@B8@A8
@Um@Tk@DC@DI@CS@C4
@Uh@Tr@Alh
@JO@E8@A7@Ar
@A7@Ar@C3@Br
@BI@BC@A-@A8@Is@KQ
@BC@Bs@DE@DO
@Ce@Di@CI@Ck
@Av@BL@Aw@BM
@CB@CD@ES@F-@D0@Ei@Bk@BW
@A1@BX@BK@BG
@C4@Dc@CC@Cg
@Ne@PK@BI@BO
00@Ak@Augw
@Br@BB@Bu@CQ
y@Brt@Az@BR@C3
@CK@D8lt
@Jp@Mb@C9@Df
@M1@K_@Bm@A6@B8@BW
@WE@V8@BG@Bg
@P9@RB@Do@FK@E-@F6@A-@A4
@Qw@Si@Df@Dz
@O9@Qn@Bb@Bx
@Hy@KC@Aw@Am
@Ga@FG@JN@K7
@NR@Nr@Bw@Cm
@Oi@PM@BP@Bf
@N7@Pf22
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
@G0@Hk@BY@Bq
@FV@EV@B8@Bi
@HK@GA@C5@Dd
@DN@D7@Ax@BL@BF@CH@Bp@CZ
@K7@Lh@C6@Da
@Lp@JJ@CQ@BM
dh@Bp@Ax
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
s~Schwarzach~@Db@I7a0wd@A-@A1@Ao@A9@Aq@DRc7m8
c~Ludwig-Donau-Main-Kanal~@DA@PS@Bd@Ru3@BA
c~Ludwig-Donau-Main-Kanal~@Bs@V55@BA
c~Ludwig-Donau-Main-Kanal~7@Bob@Cu
s~Moosbach~@Bz@nA@A4@NZ
s~Moosbach~@A4@NZ2p
s~Moosbach~2pq@FN
s~Moosbach~q@FN@Ax@BN
s~Moosbach~@Ax@BNd1
s~Schwarzach~a@TD@BIk
c~Ludwig-Donau-Main-Kanal~@BKj1@Ao
`.trim().split(String.fromCharCode(10));
