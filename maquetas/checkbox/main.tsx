import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Route, Routes } from 'react-router';
import { Contexto } from '../../src/ui/contexto';
import { Cabecera } from '../../src/ui/Cabecera';
import { Fondo } from '../../src/ui/Fondo';
import { Hub } from '../../src/ui/Hub';
import { Profesor } from '../../src/ui/Profesor';
import { MISIONES } from '../../src/content/missions';
import '@fontsource/rajdhani/latin-600.css';
import '@fontsource/rajdhani/latin-700.css';
import '@fontsource/share-tech-mono/latin-400.css';
import '../../src/styles/global.css';
import './maqueta.css';
const q = new URLSearchParams(location.search);
document.documentElement.className = 'est-' + (q.get('e') ?? 'hoy');
const prog = (n: number): any => ({ version: 1, logros: {}, misiones: Object.fromEntries(MISIONES.slice(0, n).map((m) => [m.id, { tutorialHecho: true, completada: true, estrellas: 3, retos: { r1: { xp: 100, fallos: 2, pistas: 0, ms: 600000 } } }])) });
const N = [['ana.ruiz','Ana','Ruiz','AnaR','alumno',true,4],['leo.sanz','Leo','Sanz','LeoS','alumno',true,3],['eva.gil','Eva','Gil','EvaG','alumno',false,1],['ivan.mora','Iván','Mora','IvanM','alumno',true,2],['prueba01','Cuenta','Pruebas','Tester1','tester',true,2]] as const;
const usuarios: any[] = [{ uid: 'p', usuario: 'profe', nombre: 'Profe', apellidos: 'Demo', alias: 'Profe', rol: 'profesor', activo: true, esInicial: true }, ...N.map((x) => ({ uid: x[0], usuario: x[0], nombre: x[1], apellidos: x[2], alias: x[3], rol: x[4], activo: x[5] }))];
const progresos: any = Object.fromEntries(N.map((x) => [x[0], { progreso: prog(x[6]), ultimaActividad: Date.now() - 864e5 }]));
function M() {
  const [config, setConfig] = useState<any>({ desbloqueadoHasta: 5, rankingActivo: true, rankingTop: 10, extrasDesactivados: [3, 5] });
  const [servicio] = useState<any>({ listarUsuarios: async () => usuarios, listarProgresos: async () => progresos, listarExamenes: async () => ({}), cambiarConfig: async (c: any) => setConfig((x: any) => ({ ...x, ...c })), cambiarActivo: async () => {}, cambiarRol: async () => {} });
  const local = q.has('local');
  const v: any = { sesion: local ? { t: 'local' } : { t: 'dentro', uid: 'p', usuario: usuarios[0] }, progreso: prog(local ? 3 : 0), config: local ? null : config, servicio: local ? null : servicio, avisos: [], actualizarMision() {}, actualizarProgreso() {}, ganarLogros: () => [], quitarAviso() {}, claveLocal: 'x', borrarProgresoLocal() {}, recargar() {} };
  return <Contexto.Provider value={v}><Fondo /><Cabecera /><Routes><Route path="/profesor" element={<Profesor />} /><Route path="*" element={<Hub />} /></Routes></Contexto.Provider>;
}
createRoot(document.getElementById('root')!).render(<HashRouter><M /></HashRouter>);
