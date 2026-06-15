import {describe, expect, it} from 'vitest'
import {splitStderrLines} from '@main/utils/process.js'

describe('splitStderrLines', () => {
	it('splits on \\n', () => {
		expect(splitStderrLines('line1\nline2')).toEqual(['line1', 'line2'])
	})

	it('splits on \\r\\n', () => {
		expect(splitStderrLines('line1\r\nline2')).toEqual(['line1', 'line2'])
	})

	it('splits on bare \\r (Windows pipe)', () => {
		expect(splitStderrLines('line1\rline2')).toEqual(['line1', 'line2'])
	})

	it('handles bare \\r with trailing content', () => {
		expect(splitStderrLines('[download] Destination: video.mp4\r[download]  50%'))
			.toEqual(['[download] Destination: video.mp4', '[download]  50%'])
	})

	it('drops empty lines after trim', () => {
		expect(splitStderrLines('a\r\r\rb\r')).toEqual(['a', 'b'])
	})

	it('trims whitespace from lines', () => {
		expect(splitStderrLines('  hello \r  world  ')).toEqual(['hello', 'world'])
	})

	it('handles mixed delimiters', () => {
		expect(splitStderrLines('a\r\nb\nc\rd')).toEqual(['a', 'b', 'c', 'd'])
	})

	it('returns empty array for blank input', () => {
		expect(splitStderrLines('')).toEqual([])
		expect(splitStderrLines('\r\n')).toEqual([])
		expect(splitStderrLines('\r')).toEqual([])
	})
})
