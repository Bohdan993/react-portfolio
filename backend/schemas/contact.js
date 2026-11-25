export default {
    name:'contact',
    title:'Контакти',
    type:'document',
    fields:[
        {
            name:'name',
            title:'Ім\'я',
            type:'string'
        },
        {
            name:'email',
            title:'Email',
            type:'string'
        },
        {
            name:'message',
            title:'Повідомлення',
            type:'text'
        },
        // Free site check requests (frontend/api/contact.js, kind "audit") fill only the fields below.
        {
            name: 'kind',
            title: 'Тип',
            type: 'string',
            options: { list: [{ title: 'Безкоштовна перевірка сайту', value: 'audit' }] },
            description: 'Порожньо — звичайне повідомлення з форми контактів.',
        },
        {
            name: 'siteUrl',
            title: 'Сайт',
            type: 'url',
        },
        {
            name: 'contact',
            title: 'Телефон, email або Telegram',
            type: 'string',
        }
    ]
}