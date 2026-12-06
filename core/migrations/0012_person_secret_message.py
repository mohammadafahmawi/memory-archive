
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0011_personpost'),
    ]

    operations = [
        migrations.AddField(
            model_name='person',
            name='secret_message',
            field=models.TextField(blank=True),
        ),
    ]
