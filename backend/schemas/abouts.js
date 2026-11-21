export default{
    name:'abouts',
    title:'Про себе',
    type: 'document',
    fields:[
        {
            name:'title',
            title:'Заголовок',
            type:'string'
        },
        {
            name: 'titleUk',
            title: 'Заголовок (UA)',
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
        },
        {
            name: 'image',
            title: 'Зображення',
            type: 'image',
            options: {
              hotspot: true,
            },
        },
        {
            name: 'order',
            title: 'Порядок',
            type: 'number',
            description: 'Позиція картки на сайті: 1 — перша.',
        },

    ]
}