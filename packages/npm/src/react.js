'use client'
import { createElement, forwardRef, useEffect, useId, useImperativeHandle, useMemo, useRef } from 'react'
import { bind, markup } from '../core.js'

export function create(name, data) {
  const Icon = forwardRef(function Icon({ variant = 'solid', size = 24, on, ...rest }, ref) {
    const id = useId()
    const svg = useRef(null)
    const link = useRef(null)
    const state = useRef(null)
    state.current ??= { on: Boolean(on) }
    // Only a new variant draws the icon again. A new state moves the parts that are there.
    const html = useMemo(() => ({ __html: markup(data, variant, state.current.on, id) }), [variant, id])
    useImperativeHandle(ref, () => svg.current, [])
    const value = useRef(on)
    value.current = on
    useEffect(() => {
      link.current = bind(svg.current, data, state.current, value.current)
      return () => link.current.remove()
    }, [])
    useEffect(() => link.current.set(on), [on])
    const named = rest['aria-label'] || rest['aria-labelledby']
    return createElement('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', overflow: 'visible', ...(named ? { role: 'img' } : { 'aria-hidden': true }), ...rest, ref: svg, dangerouslySetInnerHTML: html })
  })
  Icon.displayName = name
  return Icon
}
