// Each menu entry refers to a dish by its position in this list.
const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
const meals = ['Breakfast','Lunch','Snacks','Dinner']
const types = ['Vegetarian','Non-Vegetarian','Dessert']
const categories = ['Quality','Variety','Hygiene','Other']
const statuses = ['Pending','Reviewed','Resolved']

function sampleData() {
  const foods = [
    ['Paneer Butter Masala','Soft paneer cubes in a rich tomato and cashew gravy.',0,49],
    ['Chicken Biryani','Fragrant basmati rice layered with spiced chicken.',1,48],
    ['Chole Bhature','Punjabi chickpea curry with fluffy fried bread.',0,46],
    ['Masala Dosa','Crisp rice crêpe with potato masala and chutney.',0,47],
    ['Poha','Flattened rice with peanuts, lemon and coriander.',0,38],
    ['Idli Sambar','Steamed rice cakes with sambar and coconut chutney.',0,41],
    ['Aloo Paratha','Potato-stuffed flatbread served with curd.',0,44],
    ['Bread Omelette','Masala omelette with toasted bread.',1,39],
    ['Dal Tadka','Yellow lentils tempered with cumin, served with rice.',0,36],
    ['Rajma Chawal','Slow-cooked kidney beans with steamed rice.',0,43],
    ['Veg Pulao','Basmati rice with peas, carrots and whole spices.',0,37],
    ['Chicken Curry','Homestyle chicken simmered in onion gravy.',1,45],
    ['Samosa','Crispy pastry filled with spiced potatoes and peas.',0,42],
    ['Red Sauce Pasta','Penne tossed in a tangy tomato and herb sauce.',0,44],
    ['Grilled Sandwich','Toasted vegetable sandwich with green chutney.',0,40],
    ['Gulab Jamun','Soft milk dumplings in cardamom syrup.',2,45]
  ]
  const dishes = foods.map(([name,description,type,total],id) => ({
    id,name,description,type:types[type],image:'images/'+id+'.jpg',total,count:10
  }))
  // Each row is one day, starting Sunday. The four arrays are meal slots.
  const week = [
    [[3],[1,10],[12],[0,15]],
    [[4],[9],[14],[0,8]],
    [[5],[2],[13],[11,10]],
    [[6],[8],[12],[1,10]],
    [[7,4],[9],[14],[2,15]],
    [[3],[10,11],[13],[0,8]],
    [[6],[2],[12],[1,10,15]]
  ]
  const menu = []
  week.forEach((row,day) => row.forEach((ids,meal) => {
    ids.forEach(id => menu.push({id,day,meal,special:meal===3 && id===ids[0]}))
  }))
  return {
    dishes,menu,feedback:[],
    polls:[{question:'What should we serve for Sunday lunch?',
      options:['Chicken Biryani','Paneer Butter Masala','Chole Bhature'],
      votes:[48,32,20],choice:null}]
  }
}
