// Finish, colour and nominal bulk density (g/cm³) for the balance estimate.
// Coatings and embedded details are applied optically to one connected solid.
export const palette={
  magnet:['steel','#7f878f',7.4],
  resin:['polymer','#d8d7d2',1.12],
  nickel:['steel','#575960',2.7],
  white:['armor','#ebe9e1',1.15],
  ivory:['armor','#d0cec6',1.15],
  shade:['armor','#b3b7ba',1.15],
  blue:['armor','#343e50',1.15],
  gun:['frame','#515967',2.7],
  iron:['frame','#333944',2.7],
  liner:['polymer','#20232a',1.12],
  steel:['steel','#b3afaa',7.8],
  rubber:['rubber','#191c22',1.09],
  amber:['enamel','#ffa120',1.15],
  orange:['enamel','#fa5b0b',1.15],
  smoke:['glass','#3a6973',1.2],
  spark:['emitter','#c0fff2',1.18],
  lens:['emitter','#30f4df',1.18],
  aqua:['emitter','#007c82',1.18]
}

export function substrate(key){
  const [surface]=palette[key]
  return {armor:'壳体树脂',enamel:'壳体树脂',frame:'铝合金',steel:key==='nickel'?'铝合金':'钢',
    polymer:'工程树脂',rubber:'弹性体',glass:'透明树脂',emitter:'光学树脂'}[surface]
}
