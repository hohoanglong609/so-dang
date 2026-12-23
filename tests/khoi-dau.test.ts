import { afterEach, describe, expect, it, vi } from 'vitest'
// @ts-expect-error script chạy bằng Node, không có kiểu
import { pickAddress } from '../scripts/xem-iphone.mjs'
import { newId } from '../src/core/id'

describe('địa chỉ cho iPhone', () => {
  const net = (address: string, o = {}) => ({ address, family: 'IPv4', internal: false, ...o })
  it('chọn Wi-Fi, bỏ mạng ảo và địa chỉ nội bộ', () => {
    expect(
      pickAddress({
        'Loopback Pseudo-Interface 1': [net('127.0.0.1', { internal: true })],
        'vEthernet (WSL)': [net('172.22.96.1')],
        'VMware Network Adapter VMnet8': [net('192.168.186.1')],
        'Local Area Connection* 2': [net('169.254.10.2')],
        'Wi-Fi': [{ address: 'fe80::1', family: 'IPv6', internal: false }, net('10.0.0.23')],
      })[0],
    ).toBe('10.0.0.23')
  })
  it('chỉ có dây mạng thì dùng dây mạng, không có mạng thì trả mảng rỗng', () => {
    expect(pickAddress({ Ethernet: [net('192.168.1.7')], 'vEthernet (Default Switch)': [net('172.20.0.1')] })[0]).toBe('192.168.1.7')
    expect(pickAddress({ lo: [net('127.0.0.1', { internal: true })] })).toEqual([])
  })
})
describe('mã định danh', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('có cả khi trang chạy http', () => {
    const real = globalThis.crypto
    vi.stubGlobal('crypto', { getRandomValues: (a: Uint8Array<ArrayBuffer>) => real.getRandomValues(a) })
    const a = newId()
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    expect(newId()).not.toBe(a)
  })
})
