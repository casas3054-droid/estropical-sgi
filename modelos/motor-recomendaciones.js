function normalize(value) {
  return String(value || '').toLowerCase().trim();
}

function scoreService(preference, service) {
  let score = 45;
  const reasons = [];
  const destinations = normalize(preference?.destinos).split(',').map(x => x.trim()).filter(Boolean);
  const activities = normalize(preference?.actividades).split(',').map(x => x.trim()).filter(Boolean);
  const dest = normalize(service.destino);
  const name = normalize(service.nombre);
  const desc = normalize(service.descripcion);
  const budget = Number(preference?.presupuesto || 0);
  const price = Number(service.precio_base || 0);

  if (destinations.some(d => dest.includes(d) || name.includes(d))) {
    score += 30;
    reasons.push('coincide con destinos preferidos');
  }
  if (activities.some(a => name.includes(a) || desc.includes(a))) {
    score += 15;
    reasons.push('coincide con actividades preferidas');
  }
  if (budget > 0 && price <= budget) {
    score += 10;
    reasons.push('se ajusta al presupuesto');
  } else if (budget > 0 && price > budget * 1.25) {
    score -= 15;
  }
  return {
    score: Math.max(0, Math.min(100, score)),
    reason: reasons.length ? reasons.join(', ') : 'alternativa disponible en el catálogo',
  };
}

module.exports = { scoreService };
