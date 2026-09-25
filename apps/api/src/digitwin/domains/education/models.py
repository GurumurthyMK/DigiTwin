"""Education domain: the student's academic reality."""

from sqlalchemy import JSON, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from digitwin.db.base import Base


class Education(Base):
    __tablename__ = "education"

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    university: Mapped[str] = mapped_column(String(200))
    degree: Mapped[str] = mapped_column(String(200))
    department: Mapped[str] = mapped_column(String(200))
    year: Mapped[int] = mapped_column(Integer)
    semester: Mapped[int] = mapped_column(Integer)
    subjects: Mapped[list[str]] = mapped_column(JSON, default=list)
