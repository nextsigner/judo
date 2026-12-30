// El guion del video de una técnica (Ctrl+G), paso por paso. No usa QML: "o" es quien hace las cosas (Grabador.qml, o la prueba
// pruebas/guion.js). Cada cosa que termina avisa con hecho(): la voz, el movimiento o un tiempo.
//
//   placas de presentación (5, 5 y 7 s) -> 2 s quieto -> presentación -> kuzushi -> tsukuri -> kake ->
//   y tres veces la técnica entera, cada una con su aviso: lenta y girando -> lenta, girando más rápido y desde arriba ->
//   a velocidad normal -> 3 s -> cierre (7 s)

var PLACAS = [5000, 5000, 7000]      // milisegundos
var ANTES = 2000
var DESPUES = 3000
var CIERRE = 7000
var LENTA = 0.25         // la misma cámara lenta de Escena.qml
var GIRO_MAXIMO = 18     // grados por segundo
// Cada vez que se muestra entera: si va lenta, cuánto más rápido gira y desde qué altura se mira (en grados; 0, la de siempre)
var TOMAS = [
    { lenta: true, giro: 1, altura: 0, aviso: "Volvemos a mostrar, en cámara lenta." },
    { lenta: true, giro: 1.3, altura: 45, aviso: "Volvemos a mostrar." },
    { lenta: false, giro: 0, altura: 0, aviso: "Volvemos a mostrar." }
]
// Cuánto más grande se ve la escena al grabar. En unas pocas técnicas, un poco menos: si no, los cuerpos se salen por los costados.
var ZOOM = 1.25
var ZOOM_DE = {
    ukigoshi: 1.22, ogoshi: 1.2, moroteseoi: 1.23, ipponseoi: 1.2, kamishiho: 1.19, koshiguruma: 1.2,
    tsurikomigoshi: 1.16, kuzurekami: 1.18, tsurigoshi: 1.2, tomoenage: 1.11, sumigaeshi: 1.12, utsurigoshi: 1.23,
    hadakajime: 1.23, yokoguruma: 1.23, ryotejime: 1.17, sodetsurikomi: 1.17, seoiotoshi: 1.2, obitorigaeshi: 1.14,
    ushirokesa: 1.22
}
function zoom(id) { return ZOOM_DE[id] || ZOOM }

// Las placas, letras blancas sobre negro: [texto, tamaño] por renglón. La 3 es el cierre, que además lleva un pie.
function placas(tec, id) {
    var cinturon = ""
    for (var i = 0; i < tec.CINTURONES.length; i++) if (tec.lista(i).indexOf(id) >= 0) cinturon = tec.CINTURONES[i].nombre.toLowerCase()
    return [
        { renglones: [["Ricardo Martín Pizarro", 2.2], ["Presenta", 1.5]], pie: "" },
        { renglones: [["Técnicas de Judo", 2.1]], pie: "" },
        { renglones: [["Cinturón " + cinturon, 1.8], [tec.T[id][0], 2.6], [tec.T[id][1], 1.4]], pie: "" },
        { renglones: [["Creado en Runik", 2.4], ["Una aplicación desarrollada por Ricardo Martín Pizarro", 1.4]], pie: "Buenos Aires Argentina 2027" }
    ]
}
// Lo que se dice, en orden: 0 presentación, 1 a 3 las fases, 4 a 6 los avisos
function textos(tec, id) {
    return [tec.dicho(id, -1), tec.dicho(id, 0), tec.dicho(id, 1), tec.dicho(id, 2)]
        .concat(TOMAS.map(function (t) { return t.aviso }))
}
// Una vuelta entera mientras dura la muestra lenta; si es corta, lo que entre sin marear
function giroPorSegundo(dura) { return Math.min(GIRO_MAXIMO, 360 / Math.max(1, dura / LENTA)) }

function crear(o) {
    var paso = "", voz = false, mov = false
    function ir(p) {
        paso = p
        voz = false
        mov = false
        if (p === "placa0" || p === "placa1" || p === "placa2") { var n = +p.charAt(5); o.placa(n); o.esperar(PLACAS[n]) }
        else if (p === "antes") { o.placa(-1); o.fase(0, true); o.esperar(ANTES) }
        else if (p === "presenta") { mov = true; o.fase(0, false); o.decir(0) }
        else if (p === "fase0" || p === "fase1" || p === "fase2") { var f = +p.charAt(4); o.fase(f, false); o.decir(f + 1) }
        else if (p.indexOf("aviso") === 0) { var a = +p.charAt(5); mov = true; o.entera(a, true); o.decir(4 + a) }
        else if (p.indexOf("toma") === 0) { voz = true; o.entera(+p.charAt(4), false) }
        else if (p === "despues") o.esperar(DESPUES)
        else if (p === "cierre") { o.placa(3); o.esperar(CIERRE) }
        else if (p === "fin") o.terminar()
    }
    var SIGUE = { placa0: "placa1", placa1: "placa2", placa2: "antes", antes: "presenta", presenta: "fase0", fase0: "fase1", fase1: "fase2", fase2: "aviso0",
        aviso0: "toma0", toma0: "aviso1", aviso1: "toma1", toma1: "aviso2", aviso2: "toma2", toma2: "despues", despues: "cierre", cierre: "fin" }
    return {
        paso: function () { return paso },
        empezar: function () { ir("placa0") },
        parar: function () { paso = "" },
        // que: "tiempo", "voz" o "movimiento" (la técnica llegó al final). Una fase pasa a la otra cuando terminaron las dos
        // cosas, para no cortar el movimiento por la mitad.
        hecho: function (que) {
            if (!SIGUE[paso]) return
            if (paso.indexOf("placa") === 0 || paso === "antes" || paso === "despues" || paso === "cierre") { if (que === "tiempo") ir(SIGUE[paso]); return }
            if (que === "voz") {
                voz = true
                if (o.alFinal()) mov = true      // justo está quieta en la última pose
            }
            // un movimiento que termina antes que la voz no cuenta: se repite, y vale el que termine después
            if (que === "movimiento") mov = voz || mov
            if (voz && mov) ir(SIGUE[paso])
        }
    }
}
