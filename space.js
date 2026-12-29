// Index is also the physical slot, counted upwards from the base of the vehicle.
export const parts=[
 {name:'Engines',cost:1,requires:[]},
 {name:'Fuel tanks',cost:2,requires:[0]},
 {name:'Upper stage',cost:2,requires:[1]},
 {name:'Guidance',cost:2,requires:[0]},
 {name:'Crew capsule',cost:3,requires:[2,3]}
]
export const factions=['United States','Soviet Union']
export const agencyDeck=agency=>[1,2,3,4,5].map(n=>(agency===0?'usa':'ussr')+n)
