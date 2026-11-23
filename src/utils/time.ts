// 相对时间
export function formatRelativeTime(iso: string): string{
    const then = new Date(iso).getTime()
    if (Number.isNaN(then)) 
        return ''

    const sec = Math.floor((Date.now() - then) / 1000)
    if (sec < 60)
        return '刚刚'

    const min = Math.floor(sec / 60)
    if (min < 60)
        return `${min}分钟前`

    const hour = Math.floor(min / 60)
    if (hour < 24)
        return `${hour}小时前`

    const day = Math.floor(hour / 24)
    if (day < 7)
        return `${day}天前`

    const d = new Date(then)
    const p = (n: number) => String(n).padStart(2,'0')
    const sameYear = d.getFullYear() === new Date().getFullYear()
    const md = `${p(d.getMonth()+1)} - ${p(d.getDate())}`
    return sameYear ? md : `${d.getFullYear()} - ${md}`
}

// 绝对时间
export function formatAbsoluteTime(iso: string): string{
    const d = new Date(iso)
    if (Number.isNaN(d.getTime))
        return ''

    const p = (n: number) => String(n).padStart(2,'0')
    return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}