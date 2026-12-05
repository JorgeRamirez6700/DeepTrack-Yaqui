"""Prueba de carga GET en un laboratorio autorizado. Python 3, sin dependencias."""
import argparse
import concurrent.futures
import getpass
import http.cookiejar
import json
import math
import statistics
import time
from pathlib import Path
import urllib.error
import urllib.parse
import urllib.request


class SinRedireccion(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url", help="Origen HTTPS del laboratorio, o http://localhost:8080 para H2")
    parser.add_argument("--usuarios", type=int, default=4, help="Solicitudes concurrentes; una sesión compartida")
    parser.add_argument("--rondas", type=int, default=10)
    parser.add_argument("--json", type=Path, help="Guardar métricas sin URL ni credenciales en un archivo nuevo")
    parser.add_argument("--confirmar-lab", action="store_true", required=True)
    args = parser.parse_args()
    url = urllib.parse.urlsplit(args.url)
    if (url.scheme not in ("http", "https") or not url.hostname or url.username or url.password
            or url.path not in ("", "/") or url.query or url.fragment
            or (url.scheme == "http" and url.hostname not in ("localhost", "127.0.0.1", "::1"))):
        parser.error("Usa un origen HTTPS de laboratorio o HTTP de loopback.")
    if not (1 <= args.usuarios <= 16 and 1 <= args.rondas <= 100):
        parser.error("Máximo 16 solicitudes concurrentes y 100 rondas.")
    origen = args.url.rstrip("/")
    jar = http.cookiejar.CookieJar()
    login = urllib.request.build_opener(SinRedireccion(), urllib.request.HTTPCookieProcessor(jar))
    def llamada(opener, path, data=None, headers=None):
        req = urllib.request.Request(origen + path, data=data, headers=headers or {})
        with opener.open(req, timeout=30) as res:
            return res.read()
    token = json.loads(llamada(login, "/api/auth/csrf"))
    usuario = input("Usuario de LAB: ").strip()
    password = getpass.getpass("Contraseña: ")
    try:
        llamada(login, "/api/auth/login", json.dumps({"usuario": usuario, "password": password}).encode(),
                {"Content-Type":"application/json",token["headerName"]:token["token"]})
    finally:
        del password
    try:
        cap = json.loads(llamada(login, "/api/configuracion/capacidades"))
        es_lab = cap.get("institucional") is True and cap.get("laboratorio") is True
        es_h2_local = cap.get("institucional") is False and url.hostname in ("localhost","127.0.0.1","::1")
        if not (es_lab or es_h2_local):
            raise SystemExit("Se rechaza la carga fuera de laboratorio SQL o H2 local.")
        sondas = json.loads(llamada(login, "/api/sondas"))
        if not sondas:
            raise SystemExit("No hay sondas; carga primero los datos.")
        # Cookie de sesión obtenida desde el jar para la URL real; no se imprime.
        req = urllib.request.Request(origen + "/api/sondas")
        jar.add_cookie_header(req)
        cookie = req.get_header("Cookie")
        if not cookie:
            raise SystemExit("Sin cookie válida para el origen.")
        id_ = urllib.parse.quote(sondas[0]["idSonda"], safe="")
        rutas = {
            "mapa": "/api/sondas",
            "estadisticas": "/api/estadisticas/resumen?periodo=mes",
            "tendencia": "/api/reportes/tendencia?meses=12",
            "historico": "/api/sondas/" + id_ + "/historico?rango=anio",
        }
        def medir(item):
            nombre, path = item
            inicio = time.perf_counter()
            try:
                opener = urllib.request.build_opener(SinRedireccion())
                datos = llamada(opener, path, headers={"Cookie":cookie})
                json.loads(datos)
                return nombre, (time.perf_counter()-inicio)*1000, len(datos), None
            except urllib.error.HTTPError as e:
                return nombre, 0, 0, str(e.code)
            except (OSError, ValueError):
                return nombre, 0, 0, "red/JSON"
        resultados = []
        with concurrent.futures.ThreadPoolExecutor(max_workers=args.usuarios) as pool:
            resultados.extend(pool.map(medir, list(rutas.items()) * args.rondas))
        metricas = {}
        for nombre in rutas:
            grupo = [r for r in resultados if r[0] == nombre]
            ok = [r for r in grupo if r[3] is None]
            tiempos = sorted(r[1] for r in ok)
            errores = [r[3] for r in grupo if r[3] is not None]
            metricas[nombre] = {"ok": len(ok), "total": len(grupo), "errores": errores,
                "p50_ms": round(statistics.median(tiempos), 2) if tiempos else None,
                "p95_ms": round(tiempos[math.ceil(.95 * len(tiempos))-1], 2) if tiempos else None,
                "max_ms": round(max(tiempos), 2) if tiempos else None,
                "bytes_medios": round(statistics.mean(r[2] for r in ok)) if ok else None}
            if tiempos:
                p95 = tiempos[math.ceil(.95 * len(tiempos))-1]
                print(f"{nombre:12} ok={len(ok)}/{len(grupo)} p50={statistics.median(tiempos):.1f} ms "
                      f"p95={p95:.1f} ms max={max(tiempos):.1f} ms bytes_medios={statistics.mean(r[2] for r in ok):.0f} errores={errores}")
            else:
                print(f"{nombre:12} ok=0/{len(grupo)} errores={errores}")
        if args.json:
            with args.json.open('x', encoding='utf-8') as archivo:
                json.dump({'entorno': 'SQL_LAB' if es_lab else 'H2_LOCAL', 'concurrencia': args.usuarios,
                    'rondas': args.rondas, 'endpoints': metricas}, archivo, indent=2, ensure_ascii=False)
        if any(r[3] for r in resultados):
            raise SystemExit(1)
    finally:
        try:
            token = json.loads(llamada(login, "/api/auth/csrf"))
            llamada(login, "/api/auth/logout", b"{}", {"Content-Type":"application/json",token["headerName"]:token["token"]})
        except (OSError, ValueError, KeyError):
            print("No se pudo confirmar el cierre de la sesión de laboratorio.")


if __name__ == "__main__":
    main()
