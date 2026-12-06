
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0009_memory_created_by'),
    ]

    operations = [
        migrations.AlterModelOptions(
            name='photo',
            options={'ordering': [models.OrderBy(models.F('taken_at'), descending=True, nulls_last=True), '-created_at']},
        ),
    ]
