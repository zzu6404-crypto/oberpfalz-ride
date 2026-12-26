// Oberpfalz Ride – Stadtplan Neumarkt i.d.OPf. rund um die Schützenstraße 8 (Start).
// Erzeugt aus OpenStreetMap-Daten mit tools/build-neumarkt.mjs. Kartendaten © OpenStreetMap-Mitwirkende (ODbL 1.0).
// Nullpunkt (0,0) = Schützenstraße 8. x zeigt nach Osten, z nach Süden. Einheit: Meter.
// Kompaktformat: Zeilen mit ~ getrennt, Grundrisse als Delta-Kette. Entpackt wird in world-util.js (decodeCity).
export const RAW_ROADS = `
Ringstraße~11~1~@DM@Er@A33
Kapuzinerstraße~9.5~1~@Fa@Bhm7@Aknad@Ba@Cp8@BH
Obere Marktstraße~8~2~@Dfefx
Rathausplatz~6.5~3~@EZ@J5x@Bb
Untere Marktstraße~8~2~@Ar@Bt@BJ@Cr
Rainbügl~8~2~@FL@Cr@Atmxm@Av@Aq@A5@A-
Spitalgasse~8~2~@C5@CU@Aq@Au
Fischergasse~8~2~@Eu@CT@Am@Bki@A-
Bräugasse~8~2~@BN0e@Ass@CS
Viehmarkt~8~2~@HY@K-@Bx@A0@Azg
Hirtengasse~8~2~@Bl@C-z@Arr@BN
Bockwirtsgasse~8~2~@Ao@F_@CE@Av
Abtsdorfer Gasse~8~2~c@H70ie@A-
Entengasse~8~2~@IT@Ea@BD@Aq
Klostergasse~6.5~3~@PO@A7@A73
Rosengasse~8~2~@Bj@FW@CN@BC
Kirchengasse~8~2~@HJ@DO0@Bv8@A5
Glasergasse~8~2~@CC@Kx@Al3@Allffhx03
Ulmer Gasse~8~2~@Al@GGtc
Türmergasse~8~2~@Evj@A-@Bu@CI@Ax
Zißlergasse~8~2~@DW@DE@A30@A3e@BR@Aq@BR@Ay
Kastengasse~8~2~@Cy@GVm@Bms@Bg
Herzwirtsgasse~8~2~@Ay@DG@Cu@Az
Wolfsgasse~8~2~@Cu@Azk@A0y@B-
Hofplan~6.5~3~@BV@Dr@Awc@Bu@A4
Gerichtsgasse~6.5~3~@A5@BWg@Bd
Hutmachergasse~8~2~@Bx@Bt@BU2
Heugasse~8~2~@Gt@DW6w@Ay@Ba
Botengasse~8~2~@Bd@Alh@CB
Grünbaumwirtsgasse~8~2~@Av@B2@Asp@A-@A3
Kaminfegergasse~6.5~3~@Is@FT@BGl@BA7
Sandstraße~8~2~@HS@Bgake4
Ringstraße / Sankt-Florian-Straße~9.5~1~@Wpfke
Flutgrabenweg~9.5~1~@hO@e0gf
Feldstraße~8~2~@L3@LH@Amx@A-@BHo@Avi@A3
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
Gießereistraße~8~2~@Hi@TA@BA@Bm
Schweningerstraße~8~2~@DT@Et@B6@BZ@B4@BPuv@CC@Bb
Medererstraße~8~2~@JW@FU@B6@BP@Awp
Feßmeyerstraße~8~2~6@Ep@Ck@C2
Schweningerstraße~8~2~m@Kls@CD@Ak@EZ
Stroberstraße~8~2~@Hr@Fdw6@BW4@BS5q4688@Akug@E0@BQ@A4m
Feldstraße~8~2~@Av@Fho@Bi
Zimmererstraße~8~2~@Kq@BU@Cf@BB@BD9@BB1
Wirschingstraße~8~2~@El@BNi@CTk@BR
Rennbahnstraße~8~2~@Ex@Cd@FEa
Brunnleitstraße~8~2~@JY@C5@FT@BT
Frankengasse~5~4~@Id@Eb0n@Al@B5lv
Heckengasse~8~2~1@Am3j6h
Im Kloster~8~2~@CNx0@Am@Aq4689@CE
~5~4~@Uz@Ctfv@Cf7
Hans-Dehn-Straße~7.5~2~l@ZQ@B8@BFs3@Amca6@Ak@As@B-@C2
Gerichtswiesen~7.5~2~@IU@IU@Bt@BG
Karl-Spitta-Straße~7.5~2~@EN@GE@D2@Cf
Daimlerstraße~7.5~2~@FZ@EB@BKt@BC@Al@Do@DD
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
Obere Kaserngasse~6.5~3~@Bf@HP5@BB
Hallertorstraße~8~2~@GN@GM@B7@Barq
Grünbaumwirtsgasse~6.5~3~@Bi@C3@Bg@Al
Obere Marktstraße~6.5~3~@De@DAx@Bv
Viehmarkt~8~2~@Dv@F8@A1@BC
Rosengasse~8~2~@FU@Cbm9
Pulverturmgasse~8~2~@BW@DE@Alc@CD2h3
Schwesterhausgasse~8~2~@DQ@FN9@C7
Schwesterhausgasse~8~2~h46@Aw1w
Herzwirtsgasse~8~2~@A_@Ct@BIh
~11~1~@at@XG2o
Weißenfeldplatz~9.5~1~@fm@U3l278
Kapuzinerstraße~9.5~1~@BLe@Al9
Weißenfeldplatz~8~2~@BU@Av8@BX@BA@A9
Kurt-Romstöck-Ring~11~1~@fz@NI0@FBi@CTe@A9@A0@CT@A4@Bv@BC@Bn@A8@BJ
Kurt-Romstöck-Ring~11~1~@By@MX@BD@CQp@BOj@BW
~5~4~@Iq@Fr@BF@Am
Frühlingsstraße~5~4~@CP@BYy@BG
Bahnhofplatz~7.5~2~@Ks@XG1py@BF
~5~4~@Bm@DYgag3854h
~5~4~@Pt@Mp@CO@BU6a0q@CNoj2b33bc@B9i3
~5~4~@F4@Mrgb471d@Ar@Ar@A3@Ar
Ringstraße~8~2~@Bg@CW@BK@DU
Frühlingsstraße~8~2~@D7@Dd@CB@BK3qk@CO
Kapuzinerstraße~9.5~1~@VC@Ar4fyt
Seelstraße~8~2~@Ja@CB@A1@Bk@BF@Bm
Seelstraße~8~2~@B7@DK@C1@Ec
Klostergasse~6.5~3~@MH@A5@Bj6@Bty
Bahnhofplatz~5~4~@Gh@XMokk6a1
~5~4~@JE@R1r@BB
Obere Marktstraße~8~2~@B7@Ew@Bp@C7
Badstraße~11~1~@Cu@A4@Ak1
Goldschmidtstraße~7.5~2~@Tp@Z-b@Az@Ar@Dv@Av@Ep3@BRa@A5w@BLy@At@BC@BD
Dreichlingerstraße~9.5~1~@BL@QHh@A12@Bh
Hans-Dehn-Straße~7.5~2~@KC@KE@CY@DI@Bc@BW@A2@Aq@Bq@A8
Dreichlingerstraße~9.5~1~n@Dk@BV@Cd
Hans-Dehn-Straße~7.5~2~@BV@HF@As@B0@BC@Bu
Kapuzinerstraße~9.5~1~@N0@X91@Ct
Badstraße~11~1~@BS@IO@EY@Bo@Bas@DMq
Dreichlingerstraße~9.5~1~@Mb@ZWt@A9@A1@Bh
~5~4~@Dx@TLxoy@Au@Akn
~5~4~@A8@BO@B0@BT@A2@A1
Oleanderstraße~8~2~@DS@Ev@B31h2762@C-
~5~4~@Ou@GZ@Ak00@Bw
~5~4~0r0@Bi@BG00@Aq
~5~4~6@Bi0@A0
~5~4~@BA@Gc@BQ1@B2d@B86
Freystädter Straße~11~1~@UT@Cx@Cv@CA
Freystädter Straße~11~1~@JD@Eg@BDc
~11~1~@Ex@IY6x5@Dt
Freystädter Straße~11~1~3@G3@BQt
Kurt-Romstöck-Ring~11~1~000j
Kurt-Romstöck-Ring~11~1~0j0t
~11~1~1@G26m
~5~4~@jK@DQ@B4@Bd
~5~4~@Aq@A4@BL@Bj
Freystädter Straße~11~1~@gP@Lp@CSp
~5~4~@BS@BB4@Ay
~5~4~@BO@Bf7@BU
~5~4~xj7@Bu
~5~4~@BE@Aq3@A4
~5~4~@Bl@A99@CI
~5~4~@QK@MQc2@Aq7@Aqe@Bs@B8@A2m@As0
Sankt-Florian-Straße~9.5~1~@QH@eD@A2@A4
Sankt-Florian-Straße~9.5~1~fhgi
Ringstraße~8~2~@Cs@Cu@Aw@Ao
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
Ingolstädter Straße~9.5~1~@DN@CY0@CWl@GA4qaygu@Do@FG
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
~11~1~@d3@Azb@EC
Badstraße~11~1~@Yg@Qt9i
Ringstraße~11~1~00r9@Av4
Ingolstädter Straße~11~1~6s@BA@A2
~5~4~@Dr@Us@A_@A8
~5~4~@Aly@BI@BG@BO@Ay@BY@Ao
~5~4~pq@Be@BS@B0@BG@A4q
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
~5~4~@GS@C0n6rkp@Al
Freystädter Straße~11~1~@MJ@JJ@Bdw
~5~4~@Ww@TI5@BN@Bz@A_@Ax@An@Ar@Ar
Dreichlingerstraße~9.5~1~@Rd@Sbi@BL
Dreichlingerstraße~9.5~1~7@Bp6@A-
~5~4~@Gm@D8@B0@CKws
Ingolstädter Straße~11~1~@NY@FLdf
Ingolstädter Straße/Weinberger Straße~9.5~1~dgef
Regensburger Straße~11~1~s@Akkg
Weinberger Straße~8~2~@Au@A9@At9
~5~4~@DK@CT@A_4@Cv1
~5~4~@IR@X4@Azr3baj
~5~4~@B_0q@Ap
~5~4~@M9@Pl@Az@Aobs9@BO
~5~4~@Gs@Dg@BJ@Ay@Az@BR
Bahnhofstraße~7.5~2~@GC@EP@Az@Be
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
Kurt-Romstöck-Ring~11~1~@Es@Bvzk
Badstraße~11~1~@Na@P6@Aw@An
Kurt-Romstöck-Ring~11~1~@Qp@OH@Azw
Weinberger Straße~8~2~@fI@XG@BM@As
Schweningerstraße~8~2~@D7@Ea@By@B5@CK@Cf
Deininger Weg~8~2~k@HK@C0@EM
Flutgrabenweg~9.5~1~@GF@EC@GG@EB
Deininger Weg~8~2~@C0@I5@Bm@CQ@Bs@Co
Weiherstraße~9.5~1~@Ct@cz@Am@Alkr
Regensburger Straße~11~1~@IU@cu@CQ@B2
Kurt-Romstöck-Ring~11~1~@mF@J_1@An
~11~1~2@Ci1@Bv
Kurt-Romstöck-Ring~11~1~@Hc@Vtle
Ringstraße / Sankt-Florian-Straße~9.5~1~kgjf
~5~4~3@CF1@A0
~5~4~@Al01@Ay
Freystädter Straße~11~1~@DS@SU@BV@A6
Obere Marktstraße~8~2~@PQ@EHhj
~5~4~@N5g0by@BB
~5~4~@bO@RS@BE@BN
~5~4~@MT@BDa3q6@Aq@BAkb@At@BDfg
~5~4~@I2@eP@Bsg@Bam
~5~4~@EO@UY7@Amw@Amwa
~5~4~@A4@Csj1@Ap@BI
~5~4~@KV@M0@Bu@BH
~5~4~g@Dz@Au@BC
~5~4~@Dm@A6@A3@Ao
~5~4~@Zh@TT9cr@A-8ca0@BAu@Bii@Bm@Ay
~5~4~@eE@N-@Be@Bv
~5~4~w@D0@Az@Aqj2li
~5~4~@GR@FL@Ao@Apc4
~5~4~@XP@Ic@BK@B0kb
~5~4~@YE@cPr@Bm
~5~4~@Qt@fU@A6@Ar@BA@A7
~5~4~@So@BA@Au@BC
~5~4~@Ayv@Aw@BK
~5~4~@CH@Ay@A3@Aw
~5~4~@Ld@Ojf@CMh@A45arab@Ao9g@A1@A15f6hc0@A2maa
Badstraße~11~1~@D6@KX@A2d
~5~4~@NU@Oq@Ao@Ax
~5~4~@RT@BJd@B8
~5~4~b@Bo@CWc
~5~4~@Qx@O7ik@Bc@Aqg3kn
~5~4~@fO@W-@B3@BK
Ingolstädter Straße~11~1~@Kh@THhd
~5~4~@Tl@Nyt2366@A048a2q3
~5~4~n@BE9e1gi@Bscc@Ao5
~5~4~0@Bo@A05
~5~4~o@Auc@Bo86y5
~5~4~c@Bo4y84@Ak5
~5~4~4ya@Ay
~5~4~@b8@DH@Bi@A_
~5~4~@OH@D2@BV@Bcja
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
Flutgrabenweg~9.5~1~@Cm@EE@BQ@A5
Regensburger Straße~11~1~@BQ@A5gc
Gießereistraße~8~2~@OX@Cpi0e8@B2@DOos@DO@Em
~5~4~@J9@Ekek@Aqnoy
~5~4~@ER@E7@Aut37
~5~4~@Yil@As@Axg1@Ay@Az
~5~4~@B6@DW@BI@A3
~5~4~@S9@HL@BG@Am2gh@A2gke6
~5~4~oc@BC@Bv
~5~4~@HA@OW@Ap@A1
Rathausplatz~6.5~3~@FL@jBp@BL
Klostergasse~6.5~3~@Gi@CL@Bxg@Bl2
Bahnhofstraße~7.5~2~@Dt@Nakl
~5~4~@Fx@DE@BI@An
~5~4~0@Ar@A302q
~5~4~@BC@BV@Bk12y@Bl20x
~5~4~@BJ@Sa@BS@BNg0a6@BO@BE
~5~4~@Gi@EO@Aktnv
~5~4~0a4@A3
~5~4~@Dd@J9m8mk@BY@B0@BW@C0i4@A8@At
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
~5~4~@nB@KN@Csm
Ringstraße~8~2~@IO@C-uc
Kurt-Romstöck-Ring~8~2~@Atdc0ye
Kurt-Romstöck-Ring~11~1~l@Anrk
Ringstraße~11~1~@QW@NIu6@Aki
Badstraße~11~1~@Fg@A3@Bcy
Weißenfeldplatz~9.5~1~@Cq@Fte76b
Weißenfeldplatz~9.5~1~tp4ga8
Weiherstraße~9.5~1~2@Hvg@A3
Kurt-Romstöck-Ring~11~1~@Yl@Cc@A2@Al
~5~4~@Uo@Gm@A7m8k@A8l7j
Rosengasse~8~2~@Cq@Blha@Bhe
Weißenfeldplatz~9.5~1~@CCcff
Kapuzinerstraße~9.5~1~@Ch@A5fp07
Weißenfeldplatz~8~2~@CS@Aq8x
Obere Marktstraße~8~2~@GP@Gcam
Hallertorstraße~8~2~@L3@Etze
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
Freystädter Straße~11~1~@Rd@RG@A07
~5~4~@fe@RF@BE@Aq@Aog
~5~4~@Gp@B7@Az9
Bahnhofstraße~7.5~2~@G_@QG@At@BW
~5~4~@NE@Q3pe@A72
~5~4~@WP@Cy@BCfb@Ax
Sandstraße~8~2~@WO@Ay@D8@BQ
Schweningerstraße~8~2~@DK@Jw@Ay@DR00
Schweningerstraße~8~2~r@Das@DZ
~5~4~@KN@L1@A623@Aoj11@Al
~5~4~@J0@BP@Bcu
Grünbaumwirtsgasse~8~2~@Xf@Aoq2
Ringstraße~8~2~@BF@Hy@Aq@BM
Ringstraße~8~2~@Dx@Hx@Aq@A0@A2@Bi
Frühlingsstraße~8~2~@EN@Cq8@Ao@As@Bm
Bahnhofstraße~7.5~2~@R8@Ie7q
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
Kapuzinerstraße~9.5~1~@Ho@Jyj8
Ringstraße~11~1~@K1@BO@BL1
Badstraße~11~1~@IKfu7
Regensburger Straße~11~1~@BG@FWj@Al
Pulverturmgasse~8~2~@CJ@Gnj8
Viehmarkt~8~2~@Bp@C7p8
Ulmer Gasse~8~2~@CB@DT@BJy
Gartenstraße~8~2~@BX@No@BK@Aq
Ringstraße~8~2~@Jd@P3fpfdh5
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
Stephanstraße~8~2~@K9@K2lb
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
~5~4~@Ir@Cie0@Akbmjel@Am@El
~5~4~@Bq@DDa26@At91
~5~4~g@Aro25@Aw
~5~4~9b5v9hhhnbz3h4
Sandstraße~8~2~@ea@Bi@Ei@A8
Badstraße~11~1~@HQ@OG@BO8
Hallertorstraße~8~2~@Y1@It1m
~5~4~@BC@NUw@Aq@BI@A5t@Al
~5~4~ofw@Am
~5~4~qlu@Ao
Kurt-Romstöck-Ring~11~1~@Gb@Ud@CY@BR
~5~4~@Rc@KS@A76
Schwesterhausgasse~8~2~g@Azt@Bif8
Schwesterhausgasse~8~2~g@Avf@Aw
Im Kloster~8~2~@CG@Gx3w
~6.5~3~@Gj@Aq@CO4@Bqn@Bo12d@BD3@Apa@Bxa@Bn3t44k
~6.5~3~@Dyt3rj207@Av749@Apb2b@A-c08@Ba@Au@Ara
Freystädter Straße~11~1~@L3@L6jc
Sandstraße~8~2~@O4@ML@B-y
Heckengasse~8~2~@Cw@CQtzlz
Mariahilfstraße~9.5~1~@Hs@Fs@Gx@CB
~5~4~@MZ@Dk2@A8
~5~4~@IZ@Bg1@A4z0
Gartenstraße~8~2~@BT@Ax1@Bs
~5~4~@Ss@Ldx95c
~5~4~@Am@A3@A15
Hofplan~8~2~@M9@Ax@Aq8
~6.5~3~@A6ci@BP
~6.5~3~@Bw@Ar710j73@A75@Bpr
~6.5~3~@CZre@A5jd29
~6.5~3~@BO36x
~6.5~3~@A_@A1@BC@Ak@BWo
~5~4~@Gm@GU@A40@Aul
Sankt-Florian-Straße~9.5~1~@Zf@E5@Am@Ak
Kurt-Romstöck-Ring~8~2~g@Bis7
Spitalgasse~8~2~@HY@BG@BM@Au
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
Obere Marktstraße~8~2~9j5c68a0
Kurt-Romstöck-Ring~11~1~@Oh@F_qf
~5~4~@cy@Ekb@A6t3
Medererstraße~8~2~2@hi@BW@A_
Lährer Weg~8~2~@EA@Kj@Ant@KV@Il
Hallstraße~8~2~@Pb@Lb@A25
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
~5~4~@Gf@Amja8evk
~5~4~@Bv@BT@Aw@A6
~5~4~@Bo@BC@BE@A9
~5~4~@CG@Bz@Alu188o
~5~4~achg0akm
Ringstraße~8~2~@Gf@bF@BI@CI
Ringstraße~11~1~@FO@Ear1
Ringstraße~11~1~@Ca8@CZ7
~5~4~@CC@An0b@Au3
Ringstraße~11~1~j@Au@Bt5
Ringstraße~8~2~@Mx@K_ei@Aks
~5~4~@Bjro@Auqb
~5~4~@La@YYc@BG
~5~4~dja@BI
~5~4~d9a@BA
~5~4~@BC@BK6@A4
~5~4~lpc@BG
~5~4~@Ig@R75@Akbon@BOb6zl
Kastengasse~8~2~@Cnf@BG@B0
Kastengasse~8~2~n@Avo@Aw
Kastengasse~8~2~@BP@Cpi@Au@A-@B8
Freystädter Straße~11~1~@Vp@OA@BBg
Seelstraße~8~2~@ki@U5r@BK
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
~5~4~@Mk@Db@Av2
~5~4~@JI@Io4bi99j
~5~4~q@DXtkq@A0
Ringstraße~8~2~@NB@HR@Ap@A_
Ringstraße~8~2~@An@Ale@Aq
Freystädter Straße~11~1~@Ao@Amp4
Ringstraße~8~2~@Ap@A_2q
~5~4~@JQ@F8m8c1ct
~5~4~@Hz@D-@Any
Mariahilfstraße~9.5~1~@RW@PH@Al9
~6.5~3~@JJ@Grg6f@BGd0e@BL
Münsterplatz~6.5~3~@H3@Cum0@Bytg0@Akii2
~6.5~3~@Cu@Aqj3
Münsterplatz~6.5~3~@BD@BX8k
~6.5~3~@Coi@Arin0
~6.5~3~@At@Akbh
~6.5~3~p@Bb@Bp@Dv
Obere Marktstraße~6.5~3~q@Bcq@Au@Aq@Bk
Münsterplatz~6.5~3~@BL@Al0x
Obere Marktstraße~8~2~@EU@GQ@A_@B_
Dreichlingerstraße~9.5~1~@Qb@KG0j
Feldstraße~8~2~@Xq@CBa@At1@Azp@CF
Glasergasse~8~2~@H7@Q7f@At
Lizzy-Aumeier-Gasse~6.5~3~@Bg46@Ax1t
~6.5~3~@FV@B3tc
~6.5~3~h9@Bm@Dq
~6.5~3~i@Aqja
~11~1~@S1@YO1@A3
Zimmererstraße~8~2~@j8@LZ@GD5
~5~4~@aZ@WE9@BIs@A8
~5~4~@BK@B0@BO@B4g@Aky@A2
~5~4~@BS@CG@Atkdxf9d80as@Aygaq6ag
~5~4~@BQ@A6@BD@B3
~6.5~3~@J4@kl19@A_g@A5ib62a48@BQr@A0b17
~5~4~@Fa@E49@CO
~5~4~@QT@U657@Atw
Kapuzinerstraße~9.5~1~@Q2@ZL6@A3
~6.5~3~@DL@C9k0
~6.5~3~kkn0
~6.5~3~1i@Al7
~6.5~3~by5@BH
Freystädter Straße~11~1~@WN@Sc@BRg
Freystädter Straße~11~1~@Ch@A2@BQj
Freystädter Straße~11~1~@BQj@BCd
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
~5~4~@Ie@L6@A29
Bräugasse~8~2~@NN@Mh6u
Grünbaumwirtsgasse~8~2~@A8@BEk7
~5~4~@BV@DD@BLa
~5~4~@CK@Xgvmrv
~5~4~@CZvfdp7df
Pulverturmgasse~8~2~@BV@PT@As@BG
Adolf-Kolping-Straße~8~2~@BK@BP@Am@A8
Rainbügl~8~2~@B1@Bjk@BQ
Kirchengasse~8~2~@Gy@C0l@BZ
~6.5~3~@CD@DT1j
~5~4~@A5@H6@Anr
~5~4~@C2@Czr2@Arc
~11~1~@UX@SW4@C8
~5~4~@Ni@Tlf@Az@Ak9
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
~5~4~@B4@An1190@Alkd2
~5~4~@EF@A5@Al@A3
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
~6.5~3~@KG@cHa@Ax
~6.5~3~@E1@CQyb
Münsterplatz~6.5~3~@Bz@DWd@A31z
~6.5~3~@B6@Bfa@Am
~5~4~@C-@U-@Bdr
~5~4~@DZ@Strecm
~5~4~@JL@Pwtt@BB@BXp5
~5~4~pi@BG@Bk
~5~4~y@Bu@A9@BZ
~5~4~@BZ@BF@A-@BY
~5~4~w@Bo@A7@BV
~5~4~@CE@Av@BR@Bx@Cz@B-
~5~4~@Blw@Aun@A47
`.trim().split(String.fromCharCode(10));
