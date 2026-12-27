const SUPABASE_URL = '';
const SUPABASE_KEY = '';   
const COLLEGES = [['Jaya Engineering College','Thiruninravur, Chennai'],
['Jaya Sakthi Engineering College','Thiruninravur'],
['Jaya Institute of Technology','Poonamallee'],
['Jaya College of Engineering & Technology','Poonamallee'],


['Jaya College of Arts & Science','Thiruninravur'],
['Jaya Womens College Arts & Science','Poonamallee'],
['Jaya Arakkonam Arts and Science College','Arakkonam'],


['Ragas Dental College and Hospital',' Uthandi, Chennai'],
['Ragas School of Nursing','Uthandi, Chennai'],
['Jaya College of Physiotherapy','Thiruninravur'],
['Jaya College of Pharmacy','Thiruninravur, Chennai'],


['Jaya Polytechnic College','Thiruvallur'],
['Jaya Institute Of Technology & Polytechnic','Thiruninravur'],
['Jaya College Of Engineering & Technology & Polytechnic','Thiruninravur'],




['Jaya College of Education','Chennai'],
['Jaya College of Hotel and Catering Management','Thiruninravur'],

['Jaya School of Architecture','Poonamallee'],
['Jaya Agriculture College','Poonamallee']].map((c,i)=>({id:i+1,name:c[0],place:c[1]}));
