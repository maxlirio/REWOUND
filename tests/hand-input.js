import assert from 'node:assert/strict'

// Use the highlighted destination for plays and payments. Move and Erase
// start from a piece, so choosing the payment first requires card details.
export async function playFromHand(page,option,index,press=el=>el.click({timeout:6000})){
 const card=page.locator('.handcard[data-hand="'+option.hand+'"]')
 if(option.op==='move'||option.op==='erase'){
   await card.press('i')
   await press(page.locator('dialog[open] .handfocus [data-a="choose:'+index+'"]'))
   return
 }
 await press(card)
 const target=page.locator('.targetable[data-pick="'+index+'"]')
 await target.waitFor({timeout:6000})
 assert.equal(await page.locator('dialog[open], .eventbar aside button').count(),0)
 await press(option.op==='play'?target.locator('.erahead'):target)
}
