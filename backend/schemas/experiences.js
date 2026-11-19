export default{
    name:'experiences',
    title:'Інший досвід',
    type: 'document',
    fields:[
        {
            name:'year',
            title:'Рік',
            type:'string'
        },
        {
            name: 'yearUk',
            title: 'Рік (UA)',
            type: 'string',
            description: 'Необов\'язково. Якщо порожньо, на українській версії сайту показується англійський текст.',
        },
        {
            name:'works',
            title:'Робота',
            type:'array',
            of:[{ type:'workExperience'}]
        },
    ]
}