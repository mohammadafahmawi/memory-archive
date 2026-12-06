def can_modify(user, owner):
    if user.is_staff:
        return True
    return owner is not None and owner == user