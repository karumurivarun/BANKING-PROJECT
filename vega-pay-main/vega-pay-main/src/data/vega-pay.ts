  export const ADMIN_USER = 'varun', ADMIN_PASS = 'Varun-4037';

  /* ================= Constants ================= */
  export const DENOMS: number[] = [500,200,100,50,20,10,5,2,1];
  export const NOTE_COLOR: Record<number, string> = {500:'#4B2E83',200:'#1F6F78',100:'#B68A3D',50:'#B23A55',20:'#2F6FB0',10:'#3F8F5C',5:'#C0672E',2:'#5B6472',1:'#8A8272'};
  export const BREAK_MAP: Record<number, Array<[number, number]>> = {500:[[200,2],[100,1]],200:[[100,2]],100:[[50,2]],50:[[20,2],[10,1]],20:[[10,2]],10:[[5,2]],5:[[2,2],[1,1]],2:[[1,2]]};
  export const QUESTION_BANK: string[] = [
    "What city were you born in?",
    "What was the name of your first pet?",
    "What is your mother's maiden name?",
    "What was your first school's name?",
    "What was the make of your first vehicle?",
    "What is your favorite book?"
  ];
  export const FILTER_RANGES: Record<string, number> = {all:Infinity, '1d':1*86400000, '2d':2*86400000, '3d':3*86400000, '1w':7*86400000, '1m':30*86400000, '1y':365*86400000};
  export const FILTER_LABELS: Record<string, string> = {all:'All', '1d':'1 day', '2d':'2 days', '3d':'3 days', '1w':'1 week', '1m':'1 month', '1y':'1 year'};

  /* ================= Everyday services (real provider websites) ================= */
  export const EVERYDAY: any = {
    recharges: {
      title: 'Recharges', prompt: 'What would you like to recharge?',
      categories: [
        { key:'mobile', label:'Mobile recharge', sub:'Prepaid and postpaid', prompt:'Select your service provider',
          providers:[
            {name:'Airtel', url:'https://www.airtel.in/recharge-online'},
            {name:'Jio', url:'https://www.jio.com/selfcare/recharge/mobility/'},
            {name:'Vi (Vodafone Idea)', url:'https://www.myvi.in/prepaid/online-mobile-recharge'},
            {name:'BSNL', url:'https://www.bsnl.co.in/'}
          ]},
        { key:'dth', label:'DTH recharge', sub:'Set-top box and TV', prompt:'Select your DTH provider',
          providers:[
            {name:'Tata Play', url:'https://www.tataplay.com/recharge'},
            {name:'Airtel Digital TV', url:'https://www.airtel.in/dth'},
            {name:'Dish TV', url:'https://www.dishtv.in/'},
            {name:'Sun Direct', url:'https://www.sundirect.in/'}
          ]}
      ]
    },
    tickets: {
      title: 'Ticket booking', prompt: 'What would you like to book?',
      categories: [
        { key:'train', label:'Train', sub:'IRCTC', prompt:'Book on the official railway site',
          providers:[ {name:'IRCTC', url:'https://www.irctc.co.in/nget/train-search'} ]},
        { key:'bus', label:'Bus', sub:'Compare bus operators', prompt:'Select a bus booking provider',
          providers:[
            {name:'redBus', url:'https://www.redbus.in/'},
            {name:'AbhiBus', url:'https://www.abhibus.com/'}
          ]},
        { key:'movie', label:'Movies', sub:'District', prompt:'Book movie tickets',
          providers:[ {name:'District', url:'https://www.district.in/movies/'} ]},
        { key:'flight', label:'Flight', sub:'Airlines and travel sites', prompt:'Select a flight booking provider',
          providers:[
            {name:'MakeMyTrip', url:'https://www.makemytrip.com/flights/'},
            {name:'Yatra', url:'https://www.yatra.com/'},
            {name:'IndiGo', url:'https://www.goindigo.in/'}
          ]}
      ]
    },
    bills: {
      title: 'Bill pay', prompt: 'Which bill would you like to pay?',
      categories: [
        { key:'electricity', label:'Electricity', sub:'Power distribution companies', prompt:'Select your electricity provider',
          providers:[
            {name:'APEPDCL (Andhra Pradesh Eastern)', url:'https://www.apeasternpower.com/'},
            {name:'Tata Power', url:'https://www.tatapower.com/'},
            {name:'Adani Electricity', url:'https://www.adanielectricity.com/'},
            {name:'Paytm Bill Payments', url:'https://paytm.com/electricity-bill-payment'}
          ]},
        { key:'water', label:'Water', sub:'Municipal water boards', prompt:'Select a bill payment service',
          providers:[
            {name:'Paytm Bill Payments', url:'https://paytm.com/water-bill-payment'},
            {name:'PhonePe', url:'https://www.phonepe.com/'}
          ]},
        { key:'gas', label:'Gas', sub:'Piped and cylinder gas', prompt:'Select a bill payment service',
          providers:[
            {name:'Paytm Bill Payments', url:'https://paytm.com/gas-bill-payment'},
            {name:'PhonePe', url:'https://www.phonepe.com/'}
          ]}
      ]
    }
  };


