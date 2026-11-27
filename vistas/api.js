// Modelo de cliente: acceso a la API REST, aislado de las vistas.
export function createApi(getToken, onUnauthorized) {
return async function api(url, options={}){
  const headers={'Content-Type':'application/json', ...(options.headers||{})};
  if(getToken()) headers.Authorization=`Bearer ${getToken()}`;
  const res=await fetch(url,{...options,headers});
  if(res.status===401){ onUnauthorized(); throw new Error('La sesión expiró.'); }
  const type=res.headers.get('content-type')||'';
  const data=type.includes('application/json')?await res.json():await res.text();
  if(!res.ok) throw new Error(data?.error||'No se pudo completar la operación.');
  return data;
}
}
