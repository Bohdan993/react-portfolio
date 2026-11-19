export default {
    name:'workExperience',
    title:'Досвід роботи',
    type:'document',
    fields:[
           {name:'name',
               title:'Назва',
               type:'string'
            },
            {
                name: 'nameUk',
                title: 'Назва (UA)',
                type: 'string',
                description: 'Необов\'язково. Якщо порожньо, на українській версії сайту показується англійський текст.',
            },
            {
                name:'company',
                title:'Компанія',
                type:'string'
            },
            {
                name: 'companyUk',
                title: 'Компанія (UA)',
                type: 'string',
                description: 'Необов\'язково. Якщо порожньо, на українській версії сайту показується англійський текст.',
            },
            {
                name:'description',
                title:'Опис',
                type:'text'
            },
            {
                name: 'descriptionUk',
                title: 'Опис (UA)',
                type: 'text',
                description: 'Необов\'язково. Якщо порожньо, на українській версії сайту показується англійський текст.',
            }
    ]
}