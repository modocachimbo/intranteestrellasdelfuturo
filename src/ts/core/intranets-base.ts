/* Intranets de ejemplo con las que arranca la plataforma. No se incluye en las copias separadas. */
import type { Intranet } from './intranet';

export const INTRANETS_BASE: Intranet[] = [
  { id: 'estrellas', codigo: 'lef', tipo: 'institucion', nombre: 'Institución Educativa Privada Las Estrellas del Futuro', corto: 'Las Estrellas del Futuro', lugar: 'Mazo, Végueta',
    logo: 'logo.png', color: '#1E4FC4', acento: '#FFD43B', dominios: [], modulos: null, estado: 'activa', datos: 'ejemplo', admin: { dni: '11111111', nombres: 'Luis', apellidos: 'Paredes Vega' }, creado: '2026-03-02' },
  { id: 'profesor', codigo: 'jr', tipo: 'profesor', nombre: 'Aula del Prof. Javier Rojas', corto: 'Prof. Javier Rojas', lugar: 'Química',
    logo: '', color: '#C6E000', acento: '#FFC800', tema: 'oscuro', dominios: [], modulos: ['institucion', 'escala', 'usuarios'], estado: 'activa', datos: 'ejemplo', admin: { dni: '77777777', nombres: 'Javier', apellidos: 'Rojas' }, creado: '2026-12-22' },
  { id: 'demo', codigo: 'cp', tipo: 'institucion', nombre: 'Colegio de Prueba', corto: 'Colegio de Prueba', lugar: 'Datos de prueba',
    logo: '', color: '#0F766E', acento: '#FDBA74', dominios: [], modulos: ['institucion', 'escala', 'usuarios', 'admision', 'matricula', 'carnes'], estado: 'activa', datos: 'vacio', admin: { dni: '11111111', nombres: 'Administración', apellidos: 'de Prueba' }, creado: '2026-12-22' },
];
