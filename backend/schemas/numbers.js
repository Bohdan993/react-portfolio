export default{
    name:'numbers',
    title:'У цифрах',
    type: 'document',
    fields:[
        {
            name: 'value',
            title: 'Значення',
            type: 'number',
            description: 'Число, до якого рахує лічильник на сайті, наприклад 8.',
            validation: (Rule) => Rule.required().min(0),
        },
        {
            name: 'suffix',
            title: 'Суфікс',
            type: 'string',
            description: 'Знак після числа: «+» або «%». Якщо порожньо, на сайті нічого не додається.',
            initialValue: '+',
        },
        {
            name: 'label',
            title: 'Підпис',
            type: 'string',
            validation: (Rule) => Rule.required(),
        },
        {
            name: 'labelUk',
            title: 'Підпис (UA)',
            type: 'string',
            description: 'Необов\'язково. Якщо порожньо, на українській версії сайту показується англійський текст.',
        },
        {
            name: 'description',
            title: 'Опис',
            type: 'text'
        },
        {
            name: 'descriptionUk',
            title: 'Опис (UA)',
            type: 'text',
            description: 'Необов\'язково. Якщо порожньо, на українській версії сайту показується англійський текст.',
        },
        {
            name: 'order',
            title: 'Порядок',
            type: 'number',
            description: 'Позиція картки на сайті: 1 — перша.',
        },

    ],
    preview: {
        select: {
            title: 'label',
            value: 'value',
            suffix: 'suffix',
        },
        prepare({ title, value, suffix }) {
            return {
                title,
                subtitle: `${value ?? ''}${suffix ?? ''}`,
            }
        },
    },
}
