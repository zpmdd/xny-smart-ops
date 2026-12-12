// 个人中心、人员管理等路由使用权限标识。园区快捷入口沿用授权树节点 ID。
export function indexGrantedMenus(tree) {
  const roles = []
  const menuIds = []
  function visit(items) {
    for (const item of items) {
      roles.push(item.permsFlag)
      if (item.id != null) menuIds.push(String(item.id))
      if (item.children?.length) visit(item.children)
    }
  }
  visit(tree)
  return { roles, menuIds }
}
