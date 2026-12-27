// Oberpfalz Ride – Spielplätze aus OpenStreetMap (leisure=playground).
// Erzeugt mit tools/build-playgrounds.mjs aus game/osm/raw/osm-*.json.
// Daten © OpenStreetMap-Mitwirkende, ODbL 1.0. x/z = Mitte des echten Grundrisses (Meter),
// poly = echter OSM-Grundriss relativ zu (x, z). Indoor- und Privatspielplätze sind entfernt.
export const PG_SITES = [
  {"id":"way/1115526859","name":"Spielplatz Ringstraße","kind":"ring","hero":true,"surface":"sand","x":-132.6,"z":-203.1,"area":1643,"poly":[[-10.5,20.4],[-21.1,3.4],[-22.3,-0.3],[-22.7,-5],[-23.1,-8.6],[-19.6,-17],[-17.6,-21],[-15,-24.3],[-7.8,-31],[2.2,-19.2],[25.5,4.5],[29.5,8.1],[30.1,9],[30.3,10],[30,10.9],[29.3,12.1],[22.8,19.8]]},
  {"id":"way/1099693245","name":"Spielplatz Residenzplatz","kind":"residenz","hero":true,"surface":"sand","x":115.2,"z":-702,"area":1045,"poly":[[-9.9,-7.4],[7.4,-7.5],[9.7,-13.9],[24.7,-13.9],[24.7,-8.7],[24.3,-3.1],[22.9,9.2],[21.3,21.1],[10.6,19.6],[12,7.8],[-40.7,1.1],[-40.1,-7.3]]},
  {"id":"way/18796194","name":"Spielplatz Kapuzinerstraße / Ludwigshain","kind":"ludwigshain","hero":true,"surface":"kies","x":309.7,"z":-297.1,"area":1166,"poly":[[1.9,-29.6],[17.9,-12.5],[6.6,16.7],[1,28.9],[-4.5,35.1],[-5.8,31.5],[-10,17.6],[-16.1,-6.2]]},
  {"id":"node/603680225","name":"Wasserspielplatz","kind":"water","hero":false,"surface":"sand","x":268.3,"z":-652.9,"area":108,"poly":[[-6,-4.5],[6,-4.5],[6,4.5],[-6,4.5]]},
  {"id":"way/1103643558","name":"Spielplatz","kind":"small","hero":false,"surface":"sand","x":293.6,"z":-240.8,"area":330,"poly":[[10.4,-16.3],[12.5,-4.7],[-2.3,11.1],[-8.6,12],[-13.2,9.7],[-14.4,6]]},
  {"id":"way/1168794662","name":"Spielplatz","kind":"small","hero":false,"surface":"grass","x":150.6,"z":-687.2,"area":181,"poly":[[-4.6,3.7],[-6.9,2.8],[-8.2,1.9],[-8.6,0.6],[-8.7,-1],[-7.7,-9.1],[0.6,-7.4],[-0.1,-2.1],[10.4,0.3],[10.5,2.4],[10.2,5],[9.7,8.3]]},
];
