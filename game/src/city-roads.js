// Oberpfalz Ride – Stadtplan Neumarkt i.d.OPf. rund um die Schützenstraße 8 (Start).
// Erzeugt aus OpenStreetMap-Daten mit tools/build-neumarkt.mjs. Kartendaten © OpenStreetMap-Mitwirkende (ODbL 1.0).
// Nullpunkt (0,0) = Schützenstraße 8. x zeigt nach Osten, z nach Süden. Einheit: Meter.
// Kompaktformat: Zeilen mit ~ getrennt, Grundrisse als Delta-Kette. Entpackt wird in world-util.js (decodeCity).
export const RAW_ROADS = `
Ringstraße~11~1~@DM@Er@A33
Kapuzinerstraße~9.5~1~@Fa@Bhm7@Aknad@Ba@Cp8@BH
Nürnberger Straße~11~1~@LF@RDhf
Altdorfer Straße~11~1~@Ha@Gp2@Bn
Weiherstraße~9.5~1~@GU@Hgo@Bp
Seelstraße~8~2~@E2@Gp@DE@DK
Am Evangelienstein~9.5~1~@EV@Eus@A_
Obere Marktstraße~8~2~@Gn@SYfx
Rathausplatz~6.5~3~@EZ@J5x@Bb
Untere Marktstraße~8~2~@Ar@Bt@BV@DJ
Mühlstraße~8~2~@Ek@Glhizk
Rainbügl~8~2~@HT@C-v6@A7o@Bt@A0xm@Av@Aq@A5@A-
Spitalgasse~8~2~@FV@DQ@Aq@Au
Fischergasse~8~2~@Ee@C_@A2@CQi@A-
Bräugasse~8~2~@BBsi@A8s@CS
Viehmarkt~8~2~@Hc@LO@Bx@A0@Azg
Hirtengasse~8~2~@Bl@C-z@Arr@BN
Bockwirtsgasse~8~2~@Ao@F_@CE@Av
Abtsdorfer Gasse~8~2~a@I_2@BWe@A-
Untere Kaserngasse~8~2~@DT@Amwb
Entengasse~8~2~@E9@E4@BD@Aq
Klostergasse~6.5~3~@PO@A7@A73
Rosengasse~8~2~@Bj@FW@CN@BC
Kirchengasse~8~2~@HJ@DO0@Bv8@A5
Glasergasse~8~2~@CC@Kx@Al3@Allffhx7@BD
Ulmer Gasse~8~2~@Al@GGtc
Türmergasse~8~2~@Evj@A-@Bu@CI@Ax
Zißlergasse~8~2~@DW@DE@A30@A3e@BR@Aq@BR@Ay
Kastengasse~8~2~@Cy@GVm@Bms@Bg
Herzwirtsgasse~8~2~@Ay@DG@Cu@Az
Wolfsgasse~8~2~@Cu@Azk@A0y@B-
Hofplan~6.5~3~@BV@Dr@Awc@Bu@A4
Gerichtsgasse~6.5~3~@A5@BWg@Bd
Hutmachergasse~8~2~@Bx@Bt@BU2
Untere Kaserngasse~6.5~3~t@Ct@Cg@Ak
Heugasse~8~2~@GP@GE6w@Ay@Ba
Botengasse~8~2~@Bd@Alh@CB
Grünbaumwirtsgasse~8~2~@Av@B2@Asp@A-@A3
Kaminfegergasse~6.5~3~@Is@FT@BGl@BA7
Sandstraße~8~2~@HS@Bgake4
Ringstraße / Sankt-Florian-Straße~9.5~1~@Wpfke
Sankt-Florian-Straße~9.5~1~@Ef@FJ@Bk@CC
Feldstraße~8~2~@Z2@Y2@Amx@A-@BHo@Avi@A3
Bahnhofstraße~7.5~2~@Fj@C7@Cv@FC
Gartenstraße~8~2~@Ed@B70@Cw6e@Bi@A4
Flutgrabenweg~9.5~1~@RW@TI@A0t@Cg@Bv
Dr.-Schrauth-Straße~8~2~@Zl@YJ@Cz@BSl4@Bh1
Pointgasse~8~2~@B6@Ep@E5@Ci@BD@Ao
Giehlstraße~8~2~@EL@Fq@Bx@Cf
Martinistraße~8~2~@D2@Bm26c6@Bq@Auoo
Löwenstraße~8~2~@BA@F2@Ax@BD@DE@CPuhk3@Co1
Stephanstraße~8~2~@GQ@E2@Cn@Bd@B9@CVdj9rh@Cp
Bahnhofplatz~5~4~mc@Anq@At@Au
Schützenstraße~8~2~@Bb@Av@DO@Fve9@Ao9o4@Akg
Zollamtsstraße~8~2~@Ao@Et@CX@As
~5~4~@EH@Be@Bw@Ax
Hallstraße~8~2~@HM@DQ@B-@Dn@A0@BV@Am@BLcd
Lohgasse~8~2~@Bio@Bq@C9@BQ7
Holzgartenstraße~8~2~@Ct@A9@Bc@Au@BSg@Cwo
Hallgasse~5~4~@D-@EX@Bd@Ax
Gießereistraße~8~2~@Hi@TA@A0@BS
Schweningerstraße~8~2~@DT@Et@B6@BZ@B4@BPuv@CC@Bb
Medererstraße~8~2~@JW@FU@B6@BPsd
Feßmeyerstraße~8~2~6@Ep@CQ@Cg
Schweningerstraße~8~2~m@Kls@CD@Ak@EZ
Stroberstraße~8~2~@Hr@Fdw6@BW4@BS5q4688@Akug@E0@BQ@Ake
Feldstraße~8~2~@Av@Fho@Bi
Zimmererstraße~8~2~@KW@BM@CL@A5@BD9@BB1
Wirschingstraße~8~2~@ER@BFi@CTk@BR
Rennbahnstraße~8~2~@Ex@Cd@FEa
Brunnleitstraße~8~2~@JE@C9@E_@BP
Frankengasse~5~4~@IJ@EX0n@Al@B5lv
Heckengasse~8~2~1@Am3j6h
Im Kloster~8~2~@CNx0@Am@Aq4689@CE
Geschwister-Scholl-Weg~5~4~@Bw@F1@D0k
~5~4~@Wj@DIfv@Cf7
Hans-Dehn-Straße~7.5~2~l@ZQ@B8@BFs3@Amca6@Ak@As@B-@C2
Gerichtswiesen~7.5~2~@IU@IU@Bt@BG
Karl-Spitta-Straße~7.5~2~@Dt@Fw@DW@CL
Daimlerstraße~7.5~2~@F5@Dt@BKt@BC@Al@Do@DD
~5~4~@Ne@Tx0w@Br1
~5~4~@Kr@Mvkl5@A77t91@BJ@Ao16oo
Sterngasse~8~2~@D8@Dw@BY@Avkdmrc7
Münsterplatz~6.5~3~@GK@Cl@BB@Ao
Steingasse~8~2~@Ft@Cay@A8
Pulverturmgasse~8~2~@Ao@C2@BA@BS@BE@BKea@Ase
Rainbügl~8~2~@C_@IJ1@BM4gq@A2@BM@B-
Webergasse~8~2~@Cc@Gm@A4@BWje
Lochgasse~8~2~mh@Aw@BC
Adolf-Kolping-Straße~8~2~@BSs@BO@B6
Hafnergasse~8~2~2@BX@A8@Bm
Horngasse~8~2~@Am@A-@Anq
Schwesterhausgasse~8~2~@LC@FD0@CK
~5~4~@DR@Es@A-rj@BX
Obere Kaserngasse~6.5~3~@Bf@HP7@Bl
~5~4~@A5@CT@Bqc
Hallertorstraße~8~2~@FT@Ig@B7@Barq
Grünbaumwirtsgasse~6.5~3~@Bi@C3@Bg@Al
Obere Marktstraße~6.5~3~@De@DAx@Bv
Viehmarkt~8~2~@Dv@F8@A1@BC
Rosengasse~8~2~@FU@Cbm9
Untere Kaserngasse~8~2~@Cz@L1@Bm3
Pulverturmgasse~8~2~@EK@O6@Alc@CD2h3
Schwesterhausgasse~8~2~@DQ@FN9@C7
Schwesterhausgasse~8~2~h46@Aw1w
Herzwirtsgasse~8~2~@A_@Ct@BIh
Bernfurter Straße~8~2~@D5@RRc@D6
Prälat-Buchner-Straße~8~2~@Bt088@Asi@A82
Kanalweg~8~2~@JN@D6@Aw@B5e@BV
~5~4~@GF@C0a5g2@A4@Ame4@BA@Bd@BS@Awi0
Georg-Schuierer-Weg~5~4~@Fo@CH@Bf@BH@Art70@BX@Bo0ccc
Mittenhuberstraße~8~2~@Li@Cn@CK0
Leitgrabenweg~8~2~@Ni@B9@Arw@Bd@BS@Ax@A2xc
Weißenfeldplatz~9.5~1~@E3@Tgl278
Kapuzinerstraße~9.5~1~@BLe@Al9
Weißenfeldplatz~8~2~@BU@Av8@BX@BA@A9
Dammstraße~11~1~@N_@Kr@Bw@A3
Kurt-Romstöck-Ring~11~1~@QP@Ms@Ao@BP@BC@Bn@A8@BJ
Kurt-Romstöck-Ring~11~1~e@BPdu
Mühlstraße~5~4~@Tq@LZ@Ap4nc
Nürnberger Straße~11~1~@M9@G_@Bt@BT
Nürnberger Straße~11~1~wovn
Mühlstraße~9.5~1~@W8@Fyj3
~5~4~@OL@CM@A3ap@A1
~5~4~@HR@EY@BF@Am
Frühlingsstraße~5~4~@CP@BYy@BG
Bahnhofplatz~7.5~2~@Ks@XG1py@BF
~5~4~@Bm@DYgag3854h
Dr.-Grundler-Straße~8~2~@Kh@jR61@BI@Bd
~5~4~@FL@Wo@CO@BU6a0q@CNoj2b33bc@B9i3
~5~4~@F4@Mrgb471d@Ar@Ar@A3@Ar
Ringstraße~8~2~@Bg@CW@BK@DU
Frühlingsstraße~8~2~@D7@Dd@CB@BK3qk@CO
Nürnberger Straße~11~1~@JW@HX@Alr
Kapuzinerstraße~9.5~1~@Ls@Gs4fyt
Seelstraße~8~2~@Ja@CB@A1@Bk@BF@Bm
Seelstraße~8~2~@B7@DK@C1@Ec
Klostergasse~6.5~3~@MH@A5@Bj6@Bty
Mühlstraße~9.5~1~@Es@IJ@CTz
Am Evangelienstein~9.5~1~@Du@B38@Br
Bahnhofplatz~5~4~@O7@hOokk6a1
~5~4~@JE@R1r@BB
Obere Marktstraße~8~2~@B7@Ew@Bp@C7
Badstraße~11~1~@Cu@A4@Ak1
EFA-Straße~9.5~1~@Ge@Vr@Ci@CL@CO@CB
Goldschmidtstraße~7.5~2~@aL@vW7v@Ar@Dv@Av@Ep3@BRa@A5w@BLy@At@BC@BD
Dreichlingerstraße~9.5~1~@BH@Pzh@A12@Bh
Hans-Dehn-Straße~7.5~2~@KC@KE@CY@DI@Bc@BW@A2@Aq@BI@Ao
Dreichlingerstraße~9.5~1~n@Dk@BV@Cd
Hans-Dehn-Straße~7.5~2~@BV@HF@As@B0@BC@Bu
Kapuzinerstraße~9.5~1~@N0@X91@Ct
Badstraße~11~1~@BS@IO@EY@Bo@Bas@DMq
Amberger Straße~11~1~u@Y1lc
Untere Marktstraße~8~2~@Ml@HUfv
Nürnberger Straße~11~1~@H7@GR@BZ@BB
Dreichlingerstraße~9.5~1~@He@w2j@Ap@A1@Bh
~5~4~@Dn@S3xoy@Au@Akn
~5~4~@A8@BO@B0@BT@A2@A1
Oleanderstraße~8~2~@DS@Ev@B31h2762@C-
~5~4~@T6@cd@B-@CC
~5~4~@FL@WE@Ak00@Bw
~5~4~0r0@Bi@BG00@Aq
~5~4~6@Bi0@A0
~5~4~@BA@Gc@BQ1@B2d@B86
Freystädter Straße~11~1~@UT@Cx@Cv@CA
~5~4~@Dd@Wd@BF@Ba
~5~4~vl@BF@Bc
~5~4~a@Bw@CY@B0
~5~4~@D4oad@BX@A9
~5~4~@DD@Bb@BZ@A9@BJ@Bc
~5~4~@Bc@Au@Akqo486
Freystädter Straße~11~1~@Hf@Z6@BDc
~5~4~@eS@LS@B4@Bd
~5~4~@Aq@A4@BL@Bj
Freystädter Straße~11~1~@gP@Lp@CSp
~5~4~@BS@BB4@Ay
Woffenbacher Straße~9.5~1~@Cn@ah@BA@A9@B8@Cf
~5~4~@D2@ZC7@BU
~5~4~xj7@Bu
~5~4~@BE@Aq3@A4
~5~4~@Bl@A99@CI
~5~4~@QK@MQc2@Aq7@Aqe@Bs@B8@A2m@As0
Sankt-Florian-Straße~9.5~1~@QH@eD@A2@A4
Sankt-Florian-Straße~9.5~1~@Az@A5@A0@A6
Ringstraße~8~2~@DQ@DW@Aw@Ao
Kurt-Romstöck-Ring~11~1~@Awr@Bu@A_
Ringstraße~8~2~u@BQjtzx
Sankt-Florian-Straße~9.5~1~@BL@BP@Anx
Kurt-Romstöck-Ring~8~2~r@A6s3
~5~4~@TE@Xg@BI0
~5~4~1@By@BK0
~5~4~@Ao02@DVy2
~5~4~@B-@Ez@B9@A42@Am
Obere Marktstraße~8~2~@DR@JV2o
Obere Marktstraße~8~2~u@Ambh
Badstraße~11~1~h8vk
Ingolstädter Straße~11~1~s@Dg5x
Ingolstädter Straße~11~1~f@Bhl@Aptr
Bahnhofstraße~7.5~2~@BPxgj
Bahnhofstraße~7.5~2~0tbq
Kapuzinerstraße~9.5~1~@EO@BVaz
Kapuzinerstraße~9.5~1~9r9q
Kapuzinerstraße~5~4~00@BXq
Sankt-Florian-Straße~9.5~1~@Wt@NDcmki
~5~4~@Qk@P0@Anb@A53
Regensburger Straße~11~1~@G6@Gc@A2@BQ@Ay@Ay@D6@DW
Ingolstädter Straße~9.5~1~@DN@CY0@CWl@GA4qaygu@Da@Ey
Ingolstädter Straße~11~1~6@Gnck
Regensburger Straße~11~1~@Ay@Aqn@Al
Weinberger Straße~8~2~@Ak@Av@Cy@A8@HI@EIoc@Ak4@BCw
Ingolstädter Straße~9.5~1~@Bf@Bu8@A7en
Ingolstädter Straße~9.5~1~3@BN1s6@Ay
Weinberger Straße~8~2~@Aol@Am7
Weinberger Straße~8~2~o@Am1p
~5~4~i@FW1@DU
~5~4~@FI@Gg@Dd@FL5r95l1z23h
~5~4~@CV@Bmt@Ap
Mühlstraße~9.5~1~@E1@mvhp
Mühlstraße~9.5~1~f8eam4
Altdorfer Straße~11~1~1xbx
Altdorfer Straße~11~1~3@Bdhk9@Ak
~5~4~@Lx@BSju@At@Ayr1zr
Am Evangelienstein~9.5~1~@UA@DL0@A3b@Ar
Am Evangelienstein~9.5~1~z@BVq@Asa@Aq
~5~4~@FH@Fse@Ax
~5~4~e@Ax@Avdg@An@Akj
~5~4~4@BJf@A6
~5~4~@B6m8v9pjn90@BF@Au
~5~4~@BDj@BC@Al
~5~4~@Bw@Cqm@BD
Kanalweg~8~2~@RV@GZ@Bjrpd
~5~4~@Bjrx@BY
~11~1~@DK@Fc1j
Badstraße~11~1~@KK@VU9i
Ringstraße~11~1~00r9@Av4
Ingolstädter Straße~11~1~6s@BA@A2
~5~4~@Dr@Us@A_@A8
~5~4~@Aly@BI@BG@BO@Ay@BY@Ao
~5~4~pq@Be@BS@B0@BGma
~5~4~@Mp@MN@Ak@Ak1a@BF@BM
~5~4~@BH@Bw@BY@Bf
~5~4~ml0v@Ay@A5
~5~4~@Ik@Dk@Avu@BD@B1
~5~4~@CXvs@Aq
~5~4~a@At@BE@B-qh
~5~4~@A4p@A8@Bo
~5~4~@Ar@Ay@Ay@An
~5~4~@CU@DQ@A5@Am@A6@Bc@A2@Al@A1@Bb
~5~4~@Al@BG@A2@An
~5~4~ku@A2@Al
~5~4~@H1@Gtvj@CJ@Apjfdv5@A5a@Brs@Cb
~5~4~@bc@hZcc@Bwa4a1@Ashi@A32@A75b91b
~5~4~@VJ@kOn6rkp@Al
~5~4~@Kk@Ju3@A9@Bz@A_@Ax@An@Ar@Ar
~5~4~@Tp@yhly@Cld6@BV
~5~4~@Ak@BB86@Ar@A8
~5~4~@A_0@Ay@Ak
~5~4~@BF0@A-@As
~5~4~@BN0@Ca@Bk
~5~4~7w@BW@A8
Dreichlingerstraße~9.5~1~@FG@g4i@BL
Dreichlingerstraße~9.5~1~7@Bp6@A-
Dammstraße~11~1~@Rk@aR@B5@Ak
Nürnberger Straße~11~1~@KPblfh3
~5~4~@G0ah@DT
~5~4~@DT@DRj00@Dy2@A4kc@Auf5@En
~5~4~j@Cw@Ax@BO
~5~4~0@A9@BF@B6
~5~4~0@Az@Bf@CW
~5~4~@DYzm0a@Cwf8
~5~4~@DXp@B3@C-@B6@Bs
~5~4~@D5@hi@B0@CKws
~5~4~@IF@iL@BJ@Ax
Ingolstädter Straße~11~1~@Ve@dAdf
Ingolstädter Straße/Weinberger Straße~9.5~1~dgef
Regensburger Straße~11~1~s@Akkg
Weinberger Straße~8~2~@Au@A9@At9
~5~4~@DK@CT@A_4@Cv1
~5~4~@I3@Xkd73baj
Altdorfer Straße~11~1~@DC@vr6l
Amberger Straße~11~1~@C0b@B5@BI
Dammstraße~11~1~@JP@D4@A5u
~5~4~@K9@cu@Az@Aobs9@BO
~5~4~@Gs@Dg@BJ@Ay@Az@BR
Seelstraße~8~2~@Z0@eb@A5@CM
Mühlstraße~9.5~1~@Cz@A_@FP@A3
Bahnhofstraße~7.5~2~@Q9@bM@Az@Be
Ingolstädter Straße~9.5~1~@F4@B_4@Dg
Mariahilfstraße~9.5~1~@HM@NZ@Apb
Badstraße~11~1~@FX@Fy@Ap1
Badstraße~11~1~@Ak1k2
Ingolstädter Straße~11~1~@CT@EI6q
~5~4~@S5@BT@CE@BIch@A-u
~5~4~@Lq@J0q@Au
Badstraße~11~1~@F6@LFcf
Ingolstädter Straße~11~1~cfhb
Badstraße~11~1~@CQ@BR@BVi
Kurt-Romstöck-Ring~11~1~@Tv@L5mb
Sankt-Florian-Straße~9.5~1~@Al@A9tlxf
Kurt-Romstöck-Ring~11~1~@Ka@E1@GR@Da
Badstraße~11~1~@Hs@TA@Aw@An
Kurt-Romstöck-Ring~11~1~@Qp@OH@Azw
Weinberger Straße~8~2~@fI@XG@A4w
Schweningerstraße~8~2~@D7@Ea@By@B5@CK@Cf
Deininger Weg~8~2~k@HK@Co@D4
Flutgrabenweg~9.5~1~@F1@D4@F2@D3
Deininger Weg~8~2~@Ck@Iv@Bm@CQ@Bs@Co
Weiherstraße~9.5~1~@Ct@cz@Am@Alkr
Amberger Straße~11~1~@DG@Nlne
Regensburger Straße~11~1~@FO@qU@CM@By
Kurt-Romstöck-Ring~11~1~@en@dLle
Ringstraße / Sankt-Florian-Straße~9.5~1~kgjf
~5~4~3@CF1@A0
~5~4~@Al01@Ay
Untere Marktstraße~8~2~@Lq@Bffz
Nürnberger Straße~11~1~@Fd@FP@Ax@Al
Nürnberger Straße~11~1~@BC@A6wqi8e0
Freystädter Straße~11~1~@D7@YK@BV@A6
Kurt-Romstöck-Ring~11~1~@EQ@UB@CG@BJ
Obere Marktstraße~8~2~@LA@P6hj
Mühlstraße~8~2~@Bp@R7@B7kda
~5~4~@An87@BX@BUnca6@A4
~5~4~m@Bh6@Be
~5~4~w9a@BY
~5~4~@Md@Tw0by@BB
~5~4~@bO@RS@BE@BN
~5~4~@kL@kti0@BO@Aq8cf@Bk9an293jp
~5~4~@Wa@FN@BCbiha@Ap@Aol
~5~4~@FC@Bd8k0m@DJ@B2
~5~4~@Dj@qWa3q6@Aq@BAkb@At@BDfg
~5~4~@W1@nH@Bm@BO0cp@Aq@Av@Bs
~5~4~@Bn@Bu@BC@Auq2a9@A8@Bn
~5~4~@hU@HK@Bsg@Bam
~5~4~@EO@UY7@Amw@Amc4
~5~4~@Ak@Cq00@Ap@BI
~5~4~@KB@M2@Bu@BH
~5~4~g@Dz@Au@BC
~5~4~@Dm@A6@A3@Ao
~5~4~@Zh@TT9cr@A-8ca0@BAu@Bii@Bm@Ay
~5~4~@eE@N-@Be@Bv
~5~4~w@D0@Az@Aqj2li
~5~4~@GR@FL@Ao@Apc4
~5~4~@XP@Ic@BK@B0kb
~5~4~@YE@cPr@Bm
~5~4~@Qt@fU@A6@Ar@BA@A7
~5~4~@So@BAw@Au
~5~4~@Ayv@Aw@BK
~5~4~@Nl@Nxf@CMh@A45arab@Ao9g@A1@A15f6hc0@A2maa
Badstraße~11~1~@D6@KX@A2d
~5~4~@DW@Xb@Ak@A4i3@Aur
~5~4~@WZ@EK@Art
~5~4~@PE@gyd@B8
~5~4~b@Bo@CWc
~5~4~@Qx@O7ik@Bc@Aqg3kn
~5~4~@EJ@RLg3@A2x
~5~4~@bK@HJs@Au
~5~4~@IO@vU@B3@BK
Ingolstädter Straße~11~1~@Kh@THhd
~5~4~@Tl@Nyt2366@A048a2q3
~5~4~n@BE9e1gi@Bscc@Ao5
~5~4~0@Bo@A05
~5~4~o@Auc@Bo86y5
~5~4~c@Bo4y84@Ak5
~5~4~4ya@Ay
~5~4~@b8@DH@Bi@A_
~5~4~@OH@D2@BL@BS
~5~4~@Oz@ml64a34739h01c46
~5~4~@IO@hm@Cb@By
Ringstraße~11~1~@Cm@Sv@BJ1
Viehmarkt~8~2~@Do@DPta@BT@Asxq
Pulverturmgasse~8~2~@CT@BQ@Aum@COoo3q8
Hallertorstraße~8~2~@BG@Hb@CV@BY
Hallertorstraße~8~2~@Ev@Dibe@Axo
Grünbaumwirtsgasse~8~2~@Cg@Ebsb
Grünbaumwirtsgasse~8~2~@A9o@Am9
Fischergasse~8~2~@Bw@Cx@Aq@B0
~5~4~@PI@C2@BOe
~5~4~6@V2lo@By@Bi
Regensburger Straße~11~1~@B2@Bk@Aow
~5~4~@D5@DV@B6@Bb
~5~4~@Bu@BRos@Bb@Be
~5~4~@Ax@Bm@Alz
~5~4~@BB@H9@BB3341y
~5~4~0e@BU2
~5~4~@CR@BP4@Ay@Bn8
Regensburger Straße~11~1~@An@Eoy@A0
Regensburger Straße~11~1~@Ay@BK@Am@A4
Regensburger Straße~11~1~@Bb@CH@Aq@A-
Regensburger Straße~11~1~@BM@Bygm
Regensburger Straße~11~1~@HA@HG@BC@A4
Regensburger Straße~11~1~@BC@A4@Bm@BU
Flutgrabenweg~9.5~1~@Cm@EE@BM@A3
Gießereistraße~8~2~@NH@Dji0e8@B2@DOos@DO@Em
~5~4~@J9@Ekek@Aqnoy
~5~4~@ER@E7@Aut37
~5~4~@Yil@As@Axg1@Ay@Az
~5~4~@B6@DW@BI@A3
~5~4~@S9@HL@BG@Am2gh@A2gke6
~5~4~oc@BC@Bv
Rathausplatz~6.5~3~@B0@Urp@BL
Klostergasse~6.5~3~@Gi@CL@Bxg@Bl2
Bahnhofstraße~7.5~2~@Dt@Nakl
~5~4~@Fx@DE@BI@An
~5~4~0@Ar@A302q
~5~4~@BC@BV@Bk12y@Bl20x
~5~4~@O9@TNn4je
~5~4~@N0@lo@BS@BNg0a6@BO@BE
~5~4~@Gu@EEojnv
~5~4~@U_@wl@Bq@BOgj
~5~4~@RW@m8m8mk@BY@B0@BW@C0i4@A8@At
~5~4~@PA@KVd@Ay
~5~4~@BBy@A0g
~5~4~@JP@H-@BJ3
~5~4~@BJ3xl@Bl97c
~5~4~e@G-@A5@CB49k962@Ao@Bg3ela
~5~4~@A8@L9@BB0
~5~4~@E9@DDoefsn9
~5~4~@BQ@Brhkh@Au
~5~4~n39ju@A3@All19
~5~4~@K8@Cvf@BQ@A6e
~6.5~3~@K7@JB63n@BL52t@Bbg5@A2@Cqfa03
~5~4~@Bm@TAf@Bw
Weiherstraße~9.5~1~@HI@Ybw@A1
~5~4~@IU@I4d@Asp7
~5~4~@ld@J_@BI8
Amberger Straße~11~1~@e-@LN@Axw
~5~4~@B5@FY@BUm
~5~4~5k@BUm
Mühlstraße~9.5~1~@BE@BG@CV@An
Ringstraße~8~2~@XX@HMuc
Kurt-Romstöck-Ring~8~2~@Atdc0ye
Kurt-Romstöck-Ring~11~1~l@Anrk
Ringstraße~11~1~@QW@NIu6@Aki
Badstraße~11~1~@Fg@A3@Bcy
Weißenfeldplatz~9.5~1~@Cq@Fte76b
Weißenfeldplatz~9.5~1~tp4ga8
Weiherstraße~9.5~1~2@Hvi@A_0@A_
Altdorfer Straße~11~1~@Gd@HT8@A7
Altdorfer Straße~11~1~h6ey
Kurt-Romstöck-Ring~11~1~@R1@Jq@A2@Al
~5~4~@Uo@Gm@A7m8k@A8l7j
Rosengasse~8~2~@Cq@Blha@Bhe
Weißenfeldplatz~9.5~1~@CCcff
Kapuzinerstraße~9.5~1~@Ch@A5fp07
Weißenfeldplatz~8~2~@CS@Aq8x
Obere Marktstraße~8~2~@GP@Gcam
Am Evangelienstein~9.5~1~@Hq@Wt0@BP
~5~4~@Fd@CU@Aoa3e@CC@Ak
Hallertorstraße~8~2~@OD@Psze
Rainbügl~8~2~@Am@CJq@BO
Kirchengasse~8~2~@GIaf@Ap@Av@Bd
Kurt-Romstöck-Ring~11~1~@Nj@FJ@Br@Be@BD@BE@Bf@B-@Ar@BK
~5~4~@Fa@NQ@Amgqy
Pointgasse~8~2~@C5@JT1c@A4@By
~5~4~v@Bfa@A0m@As
Frühlingsstraße~8~2~@CT@Cs@Boz
Dr.-Schrauth-Straße~8~2~@G4@DA@Brs
Dr.-Schrauth-Straße~8~2~@Brs@BX@A6
Dr.Schrauth-Straße~5~4~zo@B6@A4
Dr.Schrauth-Straße~5~4~a4x@BG
~5~4~i@FE7m@Avj
~5~4~@Da@C7@BT29u
~8~2~@HB@An@Aw@BM
~5~4~@HQ@BWt8p3
~5~4~@Ar@Bl@A36
~5~4~@H3@Ef@Aze
~5~4~2@Cy@Az@Aw
~5~4~@L8@E6@Cl1
Hutmachergasse~8~2~@Fm@OP@Aue
Glasergasse~8~2~@Ax@Bwx@Bx
~5~4~@TR@El@Alyf0
~5~4~@BD@BZ@A5@Au
Woffenbacher Straße~9.5~1~@Cw@IP@As@Av
~5~4~@dW@C2@Ay@A6
~5~4~wr@Aq@Aw
~5~4~ql@Aw@Au
~5~4~@BW@Ao@Ar@As
~5~4~u@FCc@BF
~5~4~@A9bg@Bl
~5~4~@DP@A78@Av
~5~4~@Cj@GR@Aox
~5~4~@CJ@BO@B6@BJ
Freystädter Straße~11~1~@W_@d0@A07
~5~4~@fe@RF@BE@Aq@Aog
~5~4~@Gp@B7@Az9
Bahnhofstraße~7.5~2~@G_@QG@At@BW
~5~4~@NE@Q3pe@A72
~5~4~@WP@Cy@BCfb@Ax
Sandstraße~8~2~@WO@Ay@Do@BK
~5~4~@hf@E5@Ax@A7
Schweningerstraße~8~2~@kq@Oqu@B9
Schweningerstraße~8~2~r@Das@DZ
~5~4~@Rd@Ur5@BV
~5~4~v07@BR
~5~4~@Aq@Bba@BY
~5~4~@Au@BS7@BR@Al0
Untere Marktstraße~8~2~@D1@Co275d
~5~4~@ER@Azo@Aw
~5~4~@BG@Apak4@Ak
Seelstraße~8~2~@YWr9u
EFA-Straße~9.5~1~@GL@ETql
EFA-Straße~9.5~1~@A9mq0e5
~5~4~@DJ@Cjeq@Ca@BZ
~5~4~@Gp@Ca2qyb697ln69c
~5~4~@Jl@F2m@As
~5~4~@Po@Gk@A623@Aoj11@Al
Seelstraße~8~2~@LE@Il7k
~5~4~@BP@HW@BUs
Abtsdorfer Gasse~8~2~@RH@Hf3a4qo@BA
Grünbaumwirtsgasse~8~2~@GX@IIq2
Ringstraße~8~2~@BF@Hy@Aq@BM
Ringstraße~8~2~@Dx@Hx@Aq@A0@A2@Bi
Frühlingsstraße~8~2~@EN@Cq8@Ao@As@Bm
Woffenbacher Straße~9.5~1~@Ed@ODnc
Bahnhofstraße~7.5~2~@Wa@Wi7q
~5~4~@FL@L8fb7fen
~5~4~@CE@F5@Ayq
~5~4~@A2@Bj@Aso
~5~4~@DP@Ciwg9k
Rosengasse~8~2~@FC@Mt@Bm@A1
Freystädter Straße~11~1~@Qx@J8g567
Dreichlingerstraße~9.5~1~j@A02@As
Dreichlingerstraße~9.5~1~@Im@OO@Ct@EH@Cr@D3@An@A1zz
~5~4~@Be@Jfw@Aq62
Ingolstädter Straße~9.5~1~@Ja@G_dq
Viehmarkt~8~2~@JJ@Ehbk0m
Obere Marktstraße~6.5~3~@EO@KT@A8@C0
~5~4~@Gu@LZgc@BWo
Kapuzinerstraße~9.5~1~@A6@VMj8
Ringstraße~11~1~@K1@BO@BL1
Sankt-Florian-Straße~9.5~1~@Qf@Thku
Badstraße~11~1~@Yq@TSu7
Untere Kaserngasse~8~2~@Gv@Pt@BOl
Regensburger Straße~11~1~@H2@VEj@Al
Schwarzachweg~8~2~@Mh@a1b4hm
Pulverturmgasse~8~2~@KY@UOj8
Viehmarkt~8~2~@Bp@C7p8
Ulmer Gasse~8~2~@CB@DT@BJy
Gartenstraße~8~2~@BX@No@BK@Aq
Dammstraße~11~1~@CA@Z9@CQ@Ar
Dammstraße~11~1~@Cm@A_t0
Dammstraße~11~1~@Dh@A4@A7m
Dammstraße~11~1~@An@Aq@Bkx
Amberger Straße~11~1~@IC@D1@A3@Ak
Amberger Straße~11~1~@Amn@Alo
Amberger Straße~11~1~@Aqppg
Amberger Straße~11~1~@Awt@Avu
Amberger Straße~11~1~@A-@Aljc
Am Evangelienstein~9.5~1~@A8@E6s@BB
Mühlstraße~9.5~1~@Fh2@A51
Dr.-Grundler-Straße~8~2~@Px@BH@A0@BL
Nürnberger Straße~11~1~7@B5@Apt
Ringstraße~8~2~p@NWfpfdh5
Kurt-Romstöck-Ring~11~1~@Fh@Ap@Bi@BT
Kurt-Romstöck-Ring~11~1~@A7@BE@A8@BD
Kurt-Romstöck-Ring~11~1~@Fm@Et@Bb@A0
Kurt-Romstöck-Ring~11~1~@BQ@Ap@BP@Aq
Badstraße~11~1~@OG@PCpo
Ingolstädter Straße~11~1~@Ay@CC5n
Ingolstädter Straße~11~1~4@Ao3@An
~5~4~@Ct@NIa@A_
Weinberger Straße~8~2~@EA@MBm1
Regensburger Straße~11~1~@Azos@Ak
Weinberger Straße~8~2~@Ak3gj
Weinberger Straße~8~2~7vr4
Feldstraße~8~2~@Dg@D_6o
Woffenbacher Straße~9.5~1~@ZL@Yr@Ak@At
Stephanstraße~8~2~@OO@jilb
Schweningerstraße~8~2~@Pi@D-@Amr
~5~4~@FE@S1f@A-
~5~4~@E_@Bfe@A9
~5~4~@Bhtb@A0
~5~4~@BJ@HCg@A17plh@Av078n@A4
~5~4~@Cj@A42@Al37l5523e0@Ak
~5~4~@Cp@CG8r0t
~5~4~@Beuc@A559r9
~5~4~@BV@A0qdon
~5~4~@Ay@BM@Aknkj
~5~4~@By@Co@A0v
~5~4~@FA@Bdp@Aq
~5~4~@BX@Avl@Am54h3
Frühlingsstraße~8~2~@Yf@SF@Aru
Ringstraße~8~2~b9@BK@BC
Mühlstraße~5~4~@NM@GXr5
~5~4~@UT@GYo@C5
~5~4~6xa26@At91
~5~4~g@Aro25@Aw
~5~4~@l2@GV@Arj@Atx
Sandstraße~8~2~@Hl@Hs@Ei@A8
~5~4~@OB@Mz@Ap20lj0
~5~4~@DR@Cog0@A2@BD6f1d
~5~4~@Gi@Bih@A90@B9
Badstraße~11~1~@SC@Ww@A66
Hallertorstraße~8~2~@Y1@It1m
Schwarzachweg~8~2~@CO@URd@A2
Schwarzachweg~8~2~n@Bu5@Aqj@A0@A5@BO
~5~4~29@Aw0
~5~4~@EEy@CX0
Dammstraße~5~4~2@E4wh
Mühlstraße~8~2~@FO@A1h@Ak@Al@Aq
~5~4~@KJ@bew@Aq@BI@A5t@Al
~5~4~ofw@Am
~5~4~qlu@Ao
Kurt-Romstöck-Ring~11~1~@Gb@Ud@Ew@Cj
Amberger Straße~11~1~@XQ@MThc
~5~4~@Fz@Wm@A76
Schwesterhausgasse~8~2~g@Azt@Bif8
Schwesterhausgasse~8~2~g@Avf@Aw
Dammstraße~5~4~@G1@Ojib6915
Haupteingang~6.5~3~@B71tc0@Ars42s
Untere Ladenstraße~6.5~3~5@EZ2@Ds@BQz2c@BRyl20@A_j007k01@Bpj017m00@A9m0
Passage Altstadt - Neuer Markt~6.5~3~j@D41@CC@Aolb@A53@Azl2
Im Kloster~8~2~@LS@IW3w
~5~4~@Rd@Lz@BU@A6
~6.5~3~@K6@Me@CO4@Bqn@Bo12d@BD3@Apa@Bxa@Bn3t44k
~6.5~3~@Dyt3rj207@Av749@Apb2b@A-c08@Ba@Au@Ara
Schwarzachweg~8~2~@Kn@Nz9@A4
Freystädter Straße~11~1~@BP@Zujc
Carl-Zinn-Straße~8~2~@PS@aji@A0m@Aq
Sandstraße~8~2~p@OY@B-y
Heckengasse~8~2~@Cw@CQtzlz
Mariahilfstraße~9.5~1~@HY@Fm@Gd@B7
Mühlstraße~9.5~1~b@NVz5
Mühlstraße~9.5~1~@BBb@BTd
Kanalweg~8~2~@aJ@IB6@Ap
~5~4~@PS@ZO2@A8
~5~4~@IZ@Bg1@A4z0
Gartenstraße~8~2~@BT@Ax1@Bs
~5~4~@Ss@Ldx95c
~5~4~@DT@HT6@Ara74h
~5~4~@D6@Gc@A15
~5~4~@Db@KBu@Ba
~5~4~@CK@EL@Ak@Ao
Mühlstraße~9.5~1~@BS@Ic@An7
Mühlstraße~9.5~1~@Bykt5
~5~4~@ED@At8@Avc0
~5~4~@Ccx@Bmm
Hofplan~8~2~@NH@F8@Aq8
~6.5~3~@A6ci@BP
~6.5~3~@Bw@Ar710j73@A75@Bpr
~6.5~3~@CZre@A5jd2hb3
~6.5~3~@BO36x
~6.5~3~@A_@A1@BC@Ak@BWo
~5~4~@Gm@GU@A40@Aul
~5~4~@aN@RHie6@As
~5~4~@Bd@Cs@Av@BW
~5~4~@Br@BO@BW@Aw
~5~4~@Bu6yaiv
~5~4~@Am@C5@A2@Aq
Sankt-Florian-Straße~9.5~1~@Bk@LI@Am@Ak
Woffenbacher Straße~9.5~1~@Ez@Hjol
Woffenbacher Straße~9.5~1~@Ea@Fd7a5i
Kurt-Romstöck-Ring~8~2~@Aq@Oks7
Nürnberger Straße~11~1~@Iw@ILfj@Alp
~11~1~@Bh@A70c8c84i1
~11~1~udl2
Schwarzachweg~8~2~c8gl2b
Schwarzachweg~8~2~@Am@A7jq
~5~4~@CR8kn15@Anr
~5~4~kg@BE@BLa0id
Nürnberger Straße~11~1~ea4csk
Spitalgasse~8~2~@Aq@Ku@BM@Au
Spitalgasse~8~2~@BH@BX@BI@BY
Bahnhofstraße~7.5~2~@LW@Nyl@Aq
~5~4~@Cv@N6bi0a4ug@Am@B6@CS
~5~4~bs@As@A-g@Am4o
~5~4~@HI@Hcd8b1@Ar@Az
~5~4~@Bj@CL@Ar@Akiqa2@BW@Be
~5~4~@B3@Dthknc
Bahnhofstraße~7.5~2~@BF@PNds
Untere Marktstraße~8~2~@Dj@Ox760886a1
Obere Marktstraße~8~2~@CC@F2d@Al
Obere Marktstraße~8~2~ak6b5790
~5~4~@Gj@K1u@Aw
Obere Marktstraße~8~2~@Ga@Ki5c68a0
~5~4~@FZ@LDkme0i7
Kurt-Romstöck-Ring~11~1~@JH@FEqf
~5~4~@cy@Ekb@A6t3
Medererstraße~8~2~u@hO@A6@Ar
Lährer Weg~8~2~@DQ@Kfjd@KV@Il
Hallstraße~8~2~@PH@LL@A25
Hallstraße~8~2~@A0lr4ni
Freystädter Straße~11~1~@K_@Cx@BD@Aw
Freystädter Straße~11~1~@Dz@Cw@Avw
Freystädter Straße~11~1~@CF@Ba@Avs@A7k
Freystädter Straße~11~1~@Br@Aw@Av4
Freystädter Straße~11~1~@Av4@Bxi
~5~4~@Iy@K0@A1@Au@At@A4
~5~4~@C7@FF@BD@Ao@Aw@BO
~5~4~@BX@IE@BJ@A5lp@A7@CH29cd@CC@BV
~5~4~@Bf@BT@BNq
~5~4~@CH@A0d@Ar75j1
~5~4~@Aqfjcr4ng
~5~4~@B6@Bu9rep0p@A3@A5
~5~4~x@B1@Arw
~5~4~@C6@CDds1@Bo
~5~4~ce@A2xc65c
~5~4~@Dm@Fsuj099f
~5~4~@Bu@Bf@Aps
~5~4~@BE@BYef0b@An@Ar
~5~4~@FK@CQ6h5f@Bl@BF@BJ@BBd258
~5~4~@IP@At@Aw@A6
~5~4~@Bo@BC@BE@A9
~5~4~@CG@Bz@Alu188o
~5~4~achg0akm
~5~4~@Gi@sxnzbt6@A9
Ringstraße~8~2~@NB@Rs@BI@CI
Ringstraße~11~1~@FO@Ear1
Ringstraße~11~1~@Ca8@CZ7
~5~4~@CC@An0b@Au3
Ringstraße~11~1~j@Au@Bt5
Ringstraße~8~2~@Mx@K_ei@Aks
~5~4~@Bjro@Auqb
Sankt-Florian-Straße~9.5~1~@GL@Hj@Ak@Ay
Sankt-Florian-Straße~9.5~1~djek
~5~4~@R0@gQc@BG
~5~4~dja@BI
~5~4~d9a@BA
~5~4~@BC@BK6@A4
~5~4~lpc@BG
~5~4~@Ig@R75@Akbon@BOb6zl
Kastengasse~8~2~@Cnf@BG@B0
Kastengasse~8~2~n@Avo@Aw
Kastengasse~8~2~@BP@Cpi@Au@A-@B8
~5~4~@HU@Hth0hu
Freystädter Straße~11~1~@c9@Vu@A9g
Altdorfer Straße~11~1~@Wi@dV6@Ax
Seelstraße~8~2~@OA@Icr@BK
Badstraße~11~1~@Lh@Ocm3
Untere Marktstraße~8~2~@HD@Lv2bb5
Kastengasse~8~2~@Do@D46m
Obere Marktstraße~8~2~@B9@BGb@Al
Ingolstädter Straße~9.5~1~@D8@M20y
Ingolstädter Straße~9.5~1~0y0@A-
Dreichlingerstraße~9.5~1~@Rp@Eo@A7@A5rx
Dreichlingerstraße~9.5~1~mklj
Kapuzinerstraße~9.5~1~@VK@R73drv
Kapuzinerstraße~9.5~1~v@Ateyic
Kapuzinerstraße~9.5~1~@BG@A4@Asa
Kapuzinerstraße~9.5~1~@Au3@At4
Kapuzinerstraße~9.5~1~c@Am6@Am
Kapuzinerstraße~9.5~1~6@Amaf0j
Mariahilfstraße~9.5~1~u@A3@Ao1
Mariahilfstraße~9.5~1~@Ao197v3
Freystädter Straße~11~1~@Z7@MCq5
Dammstraße~11~1~@M6@Yjud
Dammstraße~11~1~@Aq@Av@Ank
Obergeschoss~6.5~3~@Bt@Ax402w302e404b0@Ax7209@Atf1p@An0583a@Be@Am0a
~6.5~3~@Aw@DY35m@A9905n@Anm26k928803@Amfi09908@Ak@Am10f505a27
~5~4~v@Ay@BOj
Kurt-Romstöck-Ring~11~1~@B9@BN@Amj
Kurt-Romstöck-Ring~11~1~@Amjsd
~5~4~@B2@UC@Av2
~5~4~@JI@Io4bi99j
~5~4~q@DXtkq@A0
Rainbügl~8~2~@Jx@W_b4n1hf
Seelstraße~8~2~@Ue@FJ@Aq@Aqes
Remontenstraße~8~2~ywmj
Ringstraße~8~2~@YP@UY@Ap@A_
Ringstraße~8~2~@An@Ale@Aq
Freystädter Straße~11~1~@Ao@Amp4
Ringstraße~8~2~@Ap@A_2q
~5~4~@JQ@F8m8c1ct
Altdorfer Straße~11~1~@Aq@b56r
Nürnberger Straße~11~1~@NNcprj5
Nürnberger Straße~11~1~@Atxgmuc
~5~4~@Fe@gO@Any
Mariahilfstraße~9.5~1~@RW@PH@Al9
Weiherstraße~9.5~1~@CV@KJ2@A_
~6.5~3~@Gz@Deg6f@BGd0e@BL
Münsterplatz~6.5~3~@H3@Cum0@Bytg0@Akii2
~6.5~3~@Cu@Aqj3
Münsterplatz~6.5~3~@BD@BX8k
~6.5~3~@Coi@Arin0
~5~4~@J9@J5dmsi
~5~4~@ELurljo
~5~4~@Amz@Art
~5~4~@Dm@BW@An@A4
~6.5~3~@JQ@JObh
~6.5~3~p@Bb@Bz@EF1d
Obere Marktstraße~6.5~3~q@Bcq@Au@Aq@Bk
Münsterplatz~6.5~3~@BL@Al0x
Obere Marktstraße~8~2~@EU@GQ@A_@B_
Dreichlingerstraße~9.5~1~@Qb@KG0j
Feldstraße~8~2~@Xq@CBa@At1@Azp@CF
Glasergasse~8~2~@H7@Q7f@At
Lizzy-Aumeier-Gasse~6.5~3~@Bg46@Ax1t
~6.5~3~@FV@B3tc
~6.5~3~7nvc
~6.5~3~d6@Bq@Dy
~6.5~3~m@Ayja
Zimmererstraße~8~2~@RG@M0@GD5
~5~4~@aZ@WE9@BIs@A8
~5~4~@BK@B0@BO@B4g@Akmy
~5~4~@BS@CG@Atkdxf9d80as@Ayga82
~5~4~@BO@A4@BB@B1
~6.5~3~@J6@kj19@A_g@A5ib62a48@BQr@A0b17
Dammstraße~11~1~@DJ@Hzwd
EFA-Straße~9.5~1~@Nk@CXmf
Woffenbacher Straße~9.5~1~@b1@EX1k
~5~4~@XO@Bcs@Au
~5~4~@XT@Gck283gl@Avx
~5~4~1b1@A5iv
~5~4~@W-@Lw9@CO
~5~4~@QT@U657@Atw
Kapuzinerstraße~9.5~1~@Q2@ZL6@A3
~6.5~3~@DL@C9k0
~6.5~3~kkn0
~6.5~3~1i@Al7
~6.5~3~by5@BH
Freystädter Straße~11~1~@WN@Sc@BRg
Freystädter Straße~11~1~@CP@Ay@A-f
Freystädter Straße~11~1~@A-f@BCd
~5~4~@Xk@PP@Ak@By
~5~4~u@Bk@Avm
Bräugasse~8~2~@KL@Eza@Au
Spitalgasse~8~2~@BL@CKka
~5~4~@Fu@Leb00m@Ap0550@Al
~6.5~3~r@M3@BHuf0ra59@B-@Av6g92
~6.5~3~k@Ap41q@BEb8r@BDa5
~6.5~3~@BE@EMte@Ap@Bh@Amj8o52o@BK84
~6.5~3~@BN@EFb4@A4@Cac3@A3@CZ
~6.5~3~@A4@Ca8o61o@BMfc1550n@BJ617nc3
~6.5~3~@A_@B_q@BI
~6.5~3~@Ay@Awv@BP
Untere Marktstraße~8~2~@Ct@F78@Am
Untere Marktstraße~8~2~e@A2ck
Rainbügl~8~2~@Ap6ffj0
~5~4~@Lo@Q6@A29
Bräugasse~8~2~@NN@Mh6u
Grünbaumwirtsgasse~8~2~@A8@BEk7
~5~4~@BV@DD@BLa
~5~4~@OT@Fj@BA@Ar
~5~4~@Qe@dEvmrv
~5~4~@CZvfdp7df
Pulverturmgasse~8~2~@BV@PT@As@BG
Adolf-Kolping-Straße~8~2~@BK@BP@Am@A8
Rainbügl~8~2~@B1@Bjk@BQ
Kirchengasse~8~2~@Gy@C0l@BZ
~6.5~3~@CD@DT1j
~5~4~@A5@H6@Anr
~5~4~@C2@Czr2@Arc
~5~4~@G1@BPf@Az@Ak9
Grünbaumwirtsgasse~6.5~3~@GU@GJ@Asf
~5~4~@En@bS@A6jw@A2k@Ay
~5~4~@Bg@Aygd6fnx
~5~4~@GD@C7@A6@Al
~5~4~md@Az@BP
~5~4~@BL@A_@Asr
~5~4~@An@A1@BO@Anm@Am
~5~4~@DI@Av@Axsp8hv
~5~4~@E1@Bagcqj@Au@A8ba
~5~4~@Ar@BMo4s@An
~5~4~j@Cw@A76
~5~4~@BK@G4e1i@Au@A85
~5~4~@DS@JBqfag
~5~4~@Bc@Akif0fb3na
~5~4~@Nm@Ix@BD60u
~5~4~@Kl@R4esfa
~5~4~@Dm@Br@Anw
~5~4~@JC@A8@A6ta2mq2i5a@Atw
~5~4~@A7@BV@A4z0b@BO@A1
~5~4~r@An@BI@At
~5~4~35@B4@BZ
~5~4~@A2@Dd@Apgd5@Av4
~5~4~@Bl@Apeay8a8
~5~4~5@Bk@Ao0gk
~5~4~8@BU@Aqr
~5~4~@Fq@Du@A5@Aq
~5~4~z@Az@Atu
~5~4~@An@A1@Avs
~5~4~@DW@Cs@BB@Aq
~5~4~@Atu57@Akn
~5~4~@EE@Bv@A4z
~5~4~@Cc@Bt@A7s
~5~4~@DF@Aug7bhda
~5~4~@Do7@Aru
~5~4~@BT@Bd@Amv
~5~4~@Bk@Altgd2
~5~4~@Dx@A7@Al@A3
~5~4~@HRlhplf
~5~4~@Bv@C9z@A507a2io5i
~5~4~@J03@Ak@Avlf@Al@As
~5~4~ke@Al@Aud2hh
~5~4~@bn@Ffbn@Anmd495@A9@A9jx
~5~4~@Ni@Ut@BHa
~5~4~5r@BXc
~5~4~e@A-v67n
~5~4~@CY@Fs@A1u
~5~4~@CH@E3@Bspc@Ak
~5~4~@DKd3b8b5n
~5~4~@FJ@H2yh6c
~5~4~g@CXm@A4
~5~4~@HF@Ftw@Aq
~6.5~3~@DU4@Ar4
~6.5~3~@Ak3v4
Rathausplatz~6.5~3~@CO@A1@A1o
Hans-Dehn-Straße~7.5~2~@GJ@ZGm@BG
Hans-Dehn-Straße~7.5~2~@Al@BB@Am@BC
~6.5~3~@KG@cHc@A9
~6.5~3~@E1@CQyb
Münsterplatz~6.5~3~@Bz@DWd@A31z
~6.5~3~@B6@Bfa@Am
~5~4~@C-@U-@Bdr
Mühlstraße~9.5~1~@B-@fpis
Altdorfer Straße~11~1~u@DH4@Ar
Amberger Straße~11~1~@IW@CTje
Amberger Straße~11~1~@CR@Beje
Amberger Straße~11~1~@Fx@Dkvk
Amberger Straße~11~1~mdle
Dammstraße~11~1~@Bb@A8mj
Dammstraße~11~1~@Clqn6
Dammstraße~11~1~@Ak9za
Dammstraße~11~1~@Ct@A-@Alk
Dammstraße~11~1~@Alkzi
Nürnberger Straße~11~1~@C5l@Atz
Nürnberger Straße~11~1~wqvp
Nürnberger Straße~11~1~mglf
Untere Marktstraße~8~2~@BI@A6fd
Untere Marktstraße~8~2~o@A27l
~5~4~@A4@JCrecm
Nürnberger Straße~11~1~@G9@OLnh
~5~4~@CN@d8tt@BB@BXp5
~5~4~pi@BG@Bk
~5~4~y@Bu@A9@BZ
~5~4~@BZ@BF@A-@BY
~5~4~w@Bo@A7@BV
~5~4~@CE@Av@BR@Bx@Cz@B-
~5~4~@Blw@Aun@A47
`.trim().split(String.fromCharCode(10));
