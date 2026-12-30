// A victory unlocks the same card in every scenario. Keys are saved in existing collections.
export const shards={
 f:{name:'The Guillotine',text:'Erase one opposing Revisionist in Era IV. You cannot choose a Commander.',
    need:'Your opponent needs a Revisionist other than a Commander in Era IV.'},
 r:{name:'The Conspiracy',text:'Choose an opposing Commander in an Era with at least two friendly units. It has 0 Power and cannot use its Action this round.',
    need:'Gather two friendly units in the opposing Commander’s Era.'},
 w:{name:'Armored Column',text:'If you are tied or behind in the Current Era, summon a 2-Power Armor token there. Remove it at round end or when it leaves play.',
    need:'You must be tied or behind in Power in the Current Era.'},
 p:{name:'The Printed Word',text:'Replay Borrowed Time, Stasis Field or Temporal Manipulation from your discard in the Current Era. Then purge that Event.',
    need:'You need a listed Event in your discard with a legal play in the Current Era.'},
 s:{name:'First Light',text:'Move one friendly Revisionist from any other Era to the Current Era, or from the Current Era to any other Era. You cannot move a Commander.',
    need:'A friendly Revisionist other than a Commander needs room to move into or out of the Current Era.'},
 b:{name:'The Last Entry',text:'Purge one friendly and one opposing 1-Power Revisionist in the Current Era. You cannot choose Commanders.',
    need:'Each side needs a non-Commander Revisionist with 1 printed Power in the Current Era.'}
}
