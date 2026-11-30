// Proyectos de «Creaciones». Para añadir uno: añade un objeto aquí y crea proyectos/<id>.html.
// Las rutas son relativas a la raíz del sitio. Campos opcionales: video, abanico, pantallas, colaboracion.
// colaboracion: 'iabusiness' pone el sello «Con IABusiness» en la tarjeta (ver COLABORADORES en componentes/creaciones.js).
export const PROYECTOS = [
  {
    id: 'crm-interno',
    titulo: 'CRM interno de MPAI',
    subtitulo: 'Lo que uso para llevar a cada cliente, de la primera llamada a que su automatización funciona. Diseño nuevo en construcción.',
    estado: 'En uso',
    fecha: '2026-11',
    portada: 'img/proyectos/crm-interno/02-hoy-mini.webp',
    pagina: 'proyectos/crm-interno.html',
    etiquetas: ['HubSpot', 'n8n', 'Next.js', 'Supabase', 'PostgreSQL'],
    destacado: true,
    video: { src: 'img/proyectos/crm-interno/reel-crm-mpai.mp4', poster: 'img/proyectos/crm-interno/reel-portada.jpg' },
    vistaPrevia: 'img/proyectos/crm-interno/reel-vista-previa.mp4', // clip ligero (8 s, sin audio) para la tarjeta
    abanico: [
      'img/proyectos/crm-interno/07-diagnostico-mini.webp',
      'img/proyectos/crm-interno/06-embudo-mini.webp',
      'img/proyectos/crm-interno/09-resultados-mini.webp'
    ]
  },
  {"id": "hompers", "titulo": "Hompers — gestión inmobiliaria con agentes de IA", "subtitulo": "Todos los leads en un solo sitio, una «carta a los Reyes» que puntúa a cada cliente, Nora al teléfono y en WhatsApp, y notas de voz de los comerciales que ponen la ficha al día.", "estado": "Cliente", "fecha": "2026-11", "portada": "img/proyectos/hompers/portada-mini.webp", "pagina": "proyectos/hompers.html", "etiquetas": ["Herramienta a medida con IA"], "colaboracion": "iabusiness", "abanico": ["img/proyectos/hompers/03-mini.webp", "img/proyectos/hompers/04-mini.webp", "img/proyectos/hompers/07-mini.webp"]},
  {"id": "standia", "titulo": "STANDIA — equipo digital y oficina técnica con IA", "subtitulo": "Para constructores de stands: agentes de IA que contestan a las agencias en su idioma, leen el render, presupuestan, lo suben al CRM y sacan los planos de producción.", "estado": "Demostración", "fecha": "2026-11", "portada": "img/proyectos/standia/portada-mini.webp", "pagina": "proyectos/standia.html", "etiquetas": ["Herramienta de IABusiness"], "colaboracion": "iabusiness", "abanico": ["img/proyectos/standia/03-mini.webp", "img/proyectos/standia/04-mini.webp", "img/proyectos/standia/02-mini.webp"]},
  // Proyectos de la web de septiembre (textos de datos_proyectos.py)
  {"id": "redes-piloto-automatico", "titulo": "Mis redes se publican solas", "subtitulo": "Calendario, publicación automática en Instagram y LinkedIn, y un flujo de respaldo que comprueba que de verdad se publicó antes de avisar por correo.", "estado": "Caso propio", "fecha": "2026-09", "portada": "img/proyectos/redes-piloto-automatico/portada-mini.webp", "pagina": "proyectos/redes-piloto-automatico.html", "etiquetas": ["Automatización"], "abanico": []},
  {"id": "crm-energia", "titulo": "CRM para consultoría energética", "subtitulo": "Plataforma para varias asesorías energéticas a la vez: contratos, facturas revisadas y comisiones calculadas solas.", "estado": "Cliente", "fecha": "2026-09", "portada": "img/proyectos/crm-energia/portada-mini.webp", "pagina": "proyectos/crm-energia.html", "etiquetas": ["CRM a medida"], "abanico": ["img/proyectos/crm-energia/02-mini.webp", "img/proyectos/crm-energia/03-mini.webp", "img/proyectos/crm-energia/04-mini.webp"]},
  {"id": "cantera", "titulo": "Cantera — clubes de fútbol base", "subtitulo": "Cuotas, morosidad, plantilla por categoría y documentación con caducidad, en un panel que usa gente sin perfil técnico.", "estado": "Cliente", "fecha": "2026-09", "portada": "img/proyectos/cantera/portada-mini.webp", "pagina": "proyectos/cantera.html", "etiquetas": ["Plataforma de gestión"], "abanico": ["img/proyectos/cantera/02-mini.webp", "img/proyectos/cantera/03-mini.webp", "img/proyectos/cantera/04-mini.webp"]},
  {"id": "distail", "titulo": "Distail — recepción y captación con IA", "subtitulo": "Diseño de qué resuelve un agente conversacional al atender una llamada y qué resuelve un flujo determinista al crear la cita.", "estado": "Cliente", "fecha": "2026-09", "portada": "img/proyectos/distail/portada-mini.webp", "pagina": "proyectos/distail.html", "etiquetas": ["Arquitectura de agente"], "abanico": ["img/proyectos/distail/02-mini.webp", "img/proyectos/distail/03-mini.webp", "img/proyectos/distail/04-mini.webp"]},
  {"id": "tapaburguer", "titulo": "Bar Tapaburguer — web, carta con QR y reservas", "subtitulo": "Web del bar, carta en tres idiomas con QR para el flyer y las mesas, reserva online y un panel para platos, menú del día, avisos y reservas.", "estado": "Demostración", "fecha": "2026-10", "portada": "img/proyectos/tapaburguer/portada-mini.webp", "pagina": "proyectos/tapaburguer.html", "etiquetas": ["Web, carta y panel"], "abanico": ["img/proyectos/tapaburguer/05-mini.webp", "img/proyectos/tapaburguer/09-mini.webp", "img/proyectos/tapaburguer/10-mini.webp"]},
  {"id": "rustik", "titulo": "Rustik Gastro Bar — carta y reservas", "subtitulo": "Sitio del restaurante con carta, galería y reserva de mesa, más un panel para que el propio negocio la actualice sin intermediarios.", "estado": "Cliente", "fecha": "2026-09", "portada": "img/proyectos/rustik/portada-mini.webp", "pagina": "proyectos/rustik.html", "etiquetas": ["Web y panel"], "abanico": ["img/proyectos/rustik/02-mini.webp", "img/proyectos/rustik/03-mini.webp", "img/proyectos/rustik/04-mini.webp"]},
  {"id": "facturetool", "titulo": "FactureTool — facturación para autónomos", "subtitulo": "Emisión de facturas con numeración correlativa y resumen por trimestres listo para la gestoría, sin servidor que mantener.", "estado": "Herramienta propia", "fecha": "2026-09", "portada": "img/proyectos/facturetool/portada-mini.webp", "pagina": "proyectos/facturetool.html", "etiquetas": ["Aplicación web"], "abanico": ["img/proyectos/facturetool/02-mini.webp", "img/proyectos/facturetool/03-mini.webp", "img/proyectos/facturetool/04-mini.webp"]},
  {"id": "barbershop", "titulo": "Barber Shop — cita online en tres pasos", "subtitulo": "Selección de servicios, duración y precio antes de confirmar, con acceso de administración para el negocio.", "estado": "Demostración", "fecha": "2026-09", "portada": "img/proyectos/barbershop/portada-mini.webp", "pagina": "proyectos/barbershop.html", "etiquetas": ["Reservas"], "abanico": ["img/proyectos/barbershop/02-mini.webp", "img/proyectos/barbershop/03-mini.webp", "img/proyectos/barbershop/04-mini.webp"]}
];
