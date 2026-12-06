export interface VnWard {
  code: string;
  name: string;
}

export interface VnDistrict {
  code: string;
  name: string;
  wards: VnWard[];
}

export interface VnProvince {
  code: string;
  name: string;
  districts: VnDistrict[];
}

export const VN_PROVINCES: VnProvince[] = [
  {
    code: '79',
    name: 'TP. Hồ Chí Minh',
    districts: [
      {
        code: '785',
        name: 'Huyện Bình Chánh',
        wards: [
          { code: '27595', name: 'Xã Bình Hưng' },
          { code: '27598', name: 'Xã Phong Phú' },
          { code: '27601', name: 'Thị trấn Tân Túc' },
          { code: '27604', name: 'Xã Vĩnh Lộc A' },
        ],
      },
      {
        code: '760',
        name: 'Quận 1',
        wards: [
          { code: '26734', name: 'Phường Bến Nghé' },
          { code: '26737', name: 'Phường Bến Thành' },
          { code: '26740', name: 'Phường Đa Kao' },
          { code: '26743', name: 'Phường Tân Định' },
        ],
      },
      {
        code: '770',
        name: 'Quận 3',
        wards: [
          { code: '27118', name: 'Phường Võ Thị Sáu' },
          { code: '27121', name: 'Phường 1' },
          { code: '27124', name: 'Phường 9' },
        ],
      },
      {
        code: '772',
        name: 'Quận 7',
        wards: [
          { code: '27211', name: 'Phường Tân Phong' },
          { code: '27214', name: 'Phường Tân Phú' },
          { code: '27217', name: 'Phường Phú Mỹ' },
        ],
      },
      {
        code: '769',
        name: 'TP. Thủ Đức',
        wards: [
          { code: '26800', name: 'Phường Thảo Điền' },
          { code: '26803', name: 'Phường An Phú' },
          { code: '26806', name: 'Phường Linh Trung' },
        ],
      },
    ],
  },
  {
    code: '01',
    name: 'Thành phố Hà Nội',
    districts: [
      {
        code: '001',
        name: 'Quận Ba Đình',
        wards: [
          { code: '00001', name: 'Phường Điện Biên' },
          { code: '00004', name: 'Phường Đội Cấn' },
          { code: '00007', name: 'Phường Ngọc Hà' },
        ],
      },
      {
        code: '002',
        name: 'Quận Hoàn Kiếm',
        wards: [
          { code: '00037', name: 'Phường Hàng Bạc' },
          { code: '00040', name: 'Phường Hàng Bài' },
          { code: '00043', name: 'Phường Tràng Tiền' },
        ],
      },
      {
        code: '005',
        name: 'Quận Cầu Giấy',
        wards: [
          { code: '00166', name: 'Phường Dịch Vọng' },
          { code: '00169', name: 'Phường Mai Dịch' },
          { code: '00172', name: 'Phường Trung Hòa' },
        ],
      },
    ],
  },
  {
    code: '48',
    name: 'Thành phố Đà Nẵng',
    districts: [
      {
        code: '490',
        name: 'Quận Hải Châu',
        wards: [
          { code: '20194', name: 'Phường Hải Châu I' },
          { code: '20197', name: 'Phường Hòa Thuận Tây' },
          { code: '20200', name: 'Phường Thạch Thang' },
        ],
      },
      {
        code: '492',
        name: 'Quận Sơn Trà',
        wards: [
          { code: '20242', name: 'Phường An Hải Bắc' },
          { code: '20245', name: 'Phường Phước Mỹ' },
        ],
      },
    ],
  },
  {
    code: '74',
    name: 'Tỉnh Bình Dương',
    districts: [
      {
        code: '718',
        name: 'TP. Thủ Dầu Một',
        wards: [
          { code: '25741', name: 'Phường Hiệp Thành' },
          { code: '25744', name: 'Phường Phú Cường' },
        ],
      },
      {
        code: '724',
        name: 'TP. Dĩ An',
        wards: [
          { code: '25945', name: 'Phường Dĩ An' },
          { code: '25948', name: 'Phường Đông Hòa' },
        ],
      },
    ],
  },
  {
    code: '92',
    name: 'Thành phố Cần Thơ',
    districts: [
      {
        code: '916',
        name: 'Quận Ninh Kiều',
        wards: [
          { code: '31117', name: 'Phường Tân An' },
          { code: '31120', name: 'Phường Xuân Khánh' },
        ],
      },
    ],
  },
];
