export default {
    name: 'testimonials',
    title: 'Відгуки',
    type: 'document',
    fields: [
        {
            name: 'name',
            title: 'Ім\'я',
            type: 'string'
        },
        {
            name: 'company',
            title: 'Компанія',
            type: 'string'
        },
        {
            name: 'companyUk',
            title: 'Компанія (UA)',
            type: 'string',
            description: 'Необов\'язково. Якщо порожньо, на українській версії сайту показується англійський текст.',
        },
        {
            name: 'image',
            title: 'Зображення',
            type: 'image',
            options: {
                hotspot: true
            }
        },
        {
            name: 'feedback',
            title: 'Текст відгуку',
            type: 'text',
        },
        {
            name: 'feedbackUk',
            title: 'Текст відгуку (UA)',
            type: 'text',
            description: 'Необов\'язково. Якщо порожньо, на українській версії сайту показується англійський текст.',
        },

    ]
}