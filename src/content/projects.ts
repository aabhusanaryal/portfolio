// What is in the projects folder. One project so far.

export const khaataReadme = `khaata
======

my bank texts me every time money moves. khaata reads those messages on
the phone and turns them into a record of what i spent, and on what.

what it does
------------
- you teach it your bank's message format once, from one of your own
  messages. before you save, it shows how many of your past messages
  the format matches.
- split a restaurant bill by photographing the receipt. the phone reads
  the items, vat and service charge, and you tick who had what.
- your share counts as your spending. the rest shows up as money people
  owe you.
- everything stays on the phone. there is no account and no bank login.

why i built it
--------------
i wanted to fix my spending habits, and i was tracking expenses in a
spreadsheet. friends saw the app and asked to use it, so a small circle
of us use it now. i plan to publish it soon.

built with
----------
kotlin, jetpack compose, room, workmanager, ml kit text recognition.

open khaata.exe in this folder to split a bill yourself.
`;

export const khaataShots = [
  ['shot-1', 'a payment.png', 'a payment, read from the bank\'s message.'],
  ['shot-2', 'check items.png', 'the bill, read from a photo. it adds up to what the bank said.'],
  ['shot-3', 'who had what.png', 'who had what, ticked by hand, one person at a time.'],
  ['shot-4', 'everyones share.png', 'everyone\'s share. the shares add up to the payment.'],
  ['shot-5', 'people.png', 'people, and what each one owes.'],
  ['shot-6', 'home.png', 'the month so far. only your share of the bill is counted.'],
] as const;
