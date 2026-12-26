// Misma lógica y textos que /diagnostico/ (peldaños, preguntas, reglas y resumen)
const LEVELS=[
  ['Diagnóstico del proceso','Siempre el primer paso'],['Automatización sin IA','Reglas fijas, datos ordenados'],
  ['Clasificar o extraer con un modelo','Un paso puntual de IA'],['Agente con documentos (RAG)','Responde con tu información'],
  ['Agente con acciones','Escribe en tus programas'],['Orquestador con subagentes','Solo si lo anterior no basta']];
const STEPS=[
  {id:'tipo',multi:1,q:'Marca los que más tiempo te quitan y trabajo te dan.',help:'Puedes marcar varios.',two:1,opts:[
    ['correos','Correos o formularios que llegan y hay que repartir'],['facturas','Facturas o documentos de los que hay que copiar datos'],
    ['consultas','Preguntas repetidas de clientes: precios, plazos, requisitos'],['citas','Citas, recordatorios y avisos'],
    ['informes','Pasar datos de un programa a otro o montar informes'],['otro','Otro proceso repetitivo']]},
  {id:'volumen',q:'¿Cuánto tiempo se va en eso?',help:'Suma lo de todo lo que has marcado, aunque sea aproximado. Los números de partida son solo un ejemplo.',fields:[
    ['personas','Personas que lo hacen','personas',1,50,1],['horas','Horas a la semana por persona','horas',0.5,40,0.5],['coste','Coste por hora','€/h',1,200,1]]},
  {id:'entrada',multi:1,q:'¿Qué llega a esos procesos?',help:'Marca todo lo que aplique.',opts:[['estructurado','Datos ordenados: un formulario, un Excel, campos fijos'],
    ['libre','Texto libre o documentos: correos, PDF, facturas distintas de cada proveedor'],['consultas','Preguntas de personas que hay que contestar con información tuya']]},
  {id:'reglas',q:'¿Las reglas para resolverlos son siempre las mismas?',opts:[['fijas','Sí: si pasa A, se hace B'],
    ['excepciones','Casi siempre, con excepciones que decide una persona'],['criterio','No: cada caso necesita criterio profesional']]},
  {id:'escribe',q:'¿Hay que crear o cambiar algo en otro programa?',opts:[['no','No, basta con preparar, clasificar o avisar'],
    ['si','Sí: escribir en el CRM, la agenda o la facturación']]},
  {id:'error',q:'¿Qué pasa si se equivoca una vez?',opts:[['leve','Se corrige después sin más'],['caro','Tiene consecuencia económica, fiscal o con un cliente']]},
  {id:'programas',multi:1,q:'¿Los programas que intervienen se pueden conectar entre sí?',help:'Marca todo lo que aplique.',opts:[['api','Sí, tienen integración o API'],
    ['archivos','Solo exportan e importan archivos'],['nose','No lo sé']]}];
const TEXTO={
  0:['Criterio, no automatización','Esta decisión no la automatizaría. Sí lo que la rodea: reunir la información, preparar el expediente y avisar. La decisión se queda con la persona.'],
  1:['Automatización sin IA','Las reglas son fijas y los datos llegan ordenados: un flujo clásico lo resuelve más barato, más rápido y sin respuestas inventadas. Meter un modelo aquí sería vender de más.'],
  2:['Un paso con modelo dentro de un flujo normal','Hay texto libre o documentos, pero las reglas se mantienen. La IA entra solo en un paso (leer y etiquetar, extraer campos) y el resto sigue siendo un flujo con la salida validada.'],
  3:['Agente con documentos (RAG)','Son preguntas repetidas que se contestan con información tuya. El agente busca el fragmento exacto, cita de dónde lo saca y, si no lo encuentra, pasa el caso a una persona.'],
  4:['Agente con acciones','Además de responder hay que escribir en tus programas. Es el escalón con más riesgo: límites, validación y revisión humana antes de tocar datos reales. Antes de plantearlo conviene comprobar que el escalón anterior no basta.']};
const SEMANAS=47; /* mismo cálculo que la calculadora de la web: horas × personas × 47 semanas laborables */
const fmt=n=>Math.round(n).toLocaleString('es-ES',{useGrouping:'always'});
function numeros(a){const sem=a.personas*a.horas,anual=sem*SEMANAS;return{sem,anual,coste:anual*a.coste}}
function recomendar(a){
  const n=numeros(a),flags=[];let nivel,tono='go',titulo;
  const ent=a.entrada||[],prog=a.programas||[],tipos=a.tipo||[];
  if(a.reglas==='criterio'){nivel=0;tono='review'}
  else if(ent.includes('consultas'))nivel=a.escribe==='si'?4:3;
  else if(ent.includes('libre'))nivel=2;else nivel=1;
  if(nivel===1&&a.escribe==='si'&&a.reglas==='excepciones')flags.push('Las excepciones las decide una persona: el flujo las aparta y te las pasa, no las resuelve solo.');
  if(a.reglas==='excepciones'&&nivel!==0)flags.push('Hay excepciones: el sistema debe saber cuándo parar y pasar el caso a una persona.');
  if(ent.includes('libre')&&a.escribe==='si')flags.push('El modelo solo propone; el flujo valida la salida antes de escribir en tus programas.');
  if(a.error==='caro')flags.push('Un fallo tiene consecuencias: una persona revisa lo importante antes de que salga o se registre.');
  if(prog.includes('archivos'))flags.push('Alguno de los programas solo permite exportaciones, sin conexión directa: es más frágil y suele encarecer el proyecto.');
  if(prog.includes('nose'))flags.push('Falta saber si los programas se pueden conectar. Se comprueba en el diagnóstico, antes de proponer nada.');
  if(tipos.some(t=>['correos','facturas','consultas','citas'].includes(t)))flags.push('Si el proceso toca datos personales de tus clientes, hace falta un contrato de encargado del tratamiento (art. 28 RGPD) antes de que el sistema acceda a ellos.');
  if(n.sem<2){tono='no';titulo='Ahora mismo, probablemente no compensa'}
  else if(n.sem<6&&nivel>=3){tono='review';titulo='Compensa solo si empiezas por algo pequeño'}
  const [t0,txt]=TEXTO[nivel];
  return{nivel,tono,titulo:titulo||t0,texto:txt,flags,n,lblNivel:LEVELS[nivel][0]};
}
function resumen(a,r){
  const procesos=STEPS[0].opts.filter(x=>(a.tipo||[]).includes(x[0])).map(x=>x[1]).join('; ');
  return ['Autodiagnóstico de proceso — MPAI-Technologies','Procesos: '+(procesos||'—'),
    `Tiempo: ${a.personas} persona(s) × ${a.horas} h/semana → ${fmt(r.n.anual)} h/año (≈ ${fmt(r.n.coste)} € a ${a.coste} €/h)`,
    'Resultado: '+r.titulo,
    ...r.flags.map(f=>'· '+f),'Quiero comentarlo contigo.'].join('\n');
}
function validar(i,a){
  const s=STEPS[i];
  if(s.multi)return (a[s.id]||[]).length?'':'Marca al menos una opción para continuar.';
  if(s.opts)return a[s.id]?'':'Elige una opción para continuar.';
  for(const [k,nom,u,min,max] of s.fields){const v=a[k];
    if(v===''||v==null||Number.isNaN(Number(v)))return `Falta ${nom.toLowerCase()}.`;
    if(Number(v)<min||Number(v)>max)return `${nom}: escribe un valor entre ${min} y ${max} ${u}.`;
    if(k==='personas'&&!Number.isInteger(Number(v)))return 'Personas: escribe un número entero.';}
  return '';
}
export {LEVELS,STEPS,TEXTO,SEMANAS,numeros,recomendar,resumen,validar,fmt};
