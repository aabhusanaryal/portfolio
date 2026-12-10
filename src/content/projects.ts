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

export const margaReadme = `marga
=====

marga finds the buses that connect two stops in the kathmandu valley.
the routes come from the people who ride them: anyone can add one, and
other riders vote on whether it is right.

what it does
------------
- pick a start and a destination, by searching or by tapping stops on
  the map. marga lists the ways to get there, with any change of bus,
  and draws the route on the map.
- each ride shows its distance and an estimated fare.
- add a route you know by tapping its stops on the map in order, with
  the yatayat that runs it and the kind of vehicle.
- new routes wait under pending until other riders vote on them.

this folder
-----------
marga.exe is the app, ported to the browser. it opens on a short
walkthrough: find a bus, then vote on a route a rider added. the real
app talked to a server; this one runs on a sample network of real
places in the valley. its lines, operators, riders and comments are
examples, not a timetable.

built with
----------
vue, ionic and capacitor for android, with leaflet maps, in 2023 with
a teammate. the port is typescript and leaflet.

source: github.com/aabhusanaryal/Marga
`;

export const margaShots = [
  ['shot-1', 'find a route.png', 'the ways to get from kalanki to chabahil.'],
  ['shot-2', 'the route.png', 'one bus on the ring road, with its distance and fare.'],
  ['shot-3', 'add a route.png', 'adding a route by tapping its stops on the map.'],
  ['shot-4', 'review.png', 'a route a rider added, with its votes and comments.'],
] as const;

export const kshetraReadme = `kshetra
=======

a 2d vector field plotter. you give it a vector valued function and it
draws an arrow at every point of a grid, coloured from blue for the
weakest to red for the strongest.

i built it in 2021 with two classmates, as the mini project for object
oriented programming (ct501) at the institute of engineering,
tribhuvan university. it was a native app in c++, drawn with sfml.

what it does
------------
- common functions: curl, a source, a sink, a charge at the origin,
  and pairs of charges.
- custom functions: type fx and fy with x, y, numbers, pi, sin, cos,
  tan and + - * / ^.
- hover an arrow to read its magnitude, angle and position.
- a slider zooms the grid in and out.

this folder
-----------
kshetra.exe is a port to the browser, with the same three screens. on
the charge functions, drag the charges, or move them with w a s d and
the arrow keys as in the original.

built with
----------
c++ and sfml. the port is typescript and canvas.

source: github.com/aabhusanaryal/Kshetra
`;

export const kshetraShots = [
  ['shot-1', 'main menu.png', 'the main menu.'],
  ['shot-2', 'common functions.png', 'curl, one of the common functions.'],
  ['shot-3', 'custom functions.png', 'plotting a function typed in.'],
] as const;
